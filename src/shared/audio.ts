import { Lemma, WordId } from './dictionary/lemma';

export interface AudioClipRequest {
  wordId: WordId;
  slot: string;
  variant: number;
}

export interface AudioClipResult {
  dataUrl: string;
}

export interface AudioTarget {
  ttsText: string;
}

const SLOT_PATTERN = /^[\p{L}]+(?:\.[\p{L}]+)*$/u;

function getSlottedValue(root: unknown, slot: string): unknown {
  let value: unknown = root;

  for (const part of slot.split('.')) {
    if (
      typeof value !== 'object' ||
      value === null ||
      !Object.prototype.hasOwnProperty.call(value, part)
    ) {
      throw new Error(`Unknown audio slot: ${slot}`);
    }
    value = (value as Record<string, unknown>)[part];
  }

  return value;
}

function getOptionalSlottedValue(root: unknown, slot: string): unknown {
  if (root === undefined) {
    return undefined;
  }

  try {
    return getSlottedValue(root, slot);
  } catch {
    return undefined;
  }
}

function getHeadwordIpa(lemma: Lemma): string | undefined {
  const ipa =
    lemma.pronunciation?.ipa.trim() ?? lemma.generatedPronunciation?.ipa.trim();

  return ipa !== undefined && ipa.length > 0 ? ipa : undefined;
}

function resolveTtsIpa(ipa: string): string {
  // TTS can resolve optional parenthesized segments differently between
  // generations. Expand them so identical IPA always produces one reading.
  return ipa.replace(/[()]/g, '');
}

export function resolveAudioTarget(
  lemma: Lemma,
  slot: string,
  variant: number,
): AudioTarget {
  if (!Number.isInteger(variant) || variant < 0) {
    throw new Error(`Invalid audio variant: ${variant}`);
  }

  if (slot === 'head') {
    if (variant !== 0) {
      throw new Error('The headword audio only has one form.');
    }

    const ipa = getHeadwordIpa(lemma);
    return {
      ttsText: ipa !== undefined ? resolveTtsIpa(ipa) : lemma.word,
    };
  }

  if (!SLOT_PATTERN.test(slot)) {
    throw new Error(`Invalid audio slot: ${slot}`);
  }

  const value = getSlottedValue(lemma, slot);
  const variations: unknown[] = Array.isArray(value)
    ? (value as unknown[])
    : [value];

  if (variant >= variations.length) {
    throw new Error(`No variant ${variant} for audio slot: ${slot}`);
  }

  const ttsText = variations[variant];
  if (typeof ttsText !== 'string' || ttsText.trim().length === 0) {
    throw new Error(`No text for audio slot: ${slot} variant ${variant}`);
  }

  const formPronunciation = getOptionalSlottedValue(
    lemma.formPronunciation,
    slot,
  );
  const pronunciationVariations: unknown[] = Array.isArray(formPronunciation)
    ? (formPronunciation as unknown[])
    : formPronunciation === undefined
    ? []
    : [formPronunciation];
  const formIpa = pronunciationVariations[variant];
  if (typeof formIpa === 'string' && formIpa.trim().length > 0) {
    return { ttsText: resolveTtsIpa(formIpa.trim()) };
  }

  if (ttsText === lemma.word) {
    const ipa = getHeadwordIpa(lemma);
    if (ipa !== undefined) {
      return { ttsText: resolveTtsIpa(ipa) };
    }
  }

  return { ttsText };
}
