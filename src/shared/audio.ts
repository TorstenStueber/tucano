import { Lemma, WordId } from './dictionary/lemma';
import { WordQuestions } from './questions';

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

interface ResolvedAudioSlot {
  ttsText: string;
  ipa: string | undefined;
}

function resolveAudioSlot(
  lemma: Lemma,
  slot: string,
  variant: number,
): ResolvedAudioSlot {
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
      ipa,
    };
  }

  if (slot.startsWith('variantPronunciation.')) {
    if (variant !== 0) {
      throw new Error('The variant pronunciation only has one form.');
    }

    const form = slot.slice('variantPronunciation.'.length);
    const ipa = lemma.variantPronunciation?.[form];
    if (ipa === undefined || ipa.trim().length === 0) {
      throw new Error(`No variant pronunciation for ${form}.`);
    }

    return { ttsText: resolveTtsIpa(ipa.trim()), ipa };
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
    const ipa = formIpa.trim();
    return { ttsText: resolveTtsIpa(ipa), ipa };
  }

  if (ttsText === lemma.word) {
    const ipa = getHeadwordIpa(lemma);
    if (ipa !== undefined) {
      return { ttsText: resolveTtsIpa(ipa), ipa };
    }
  }

  return { ttsText, ipa: undefined };
}

export function resolveAudioTarget(
  lemma: Lemma,
  slot: string,
  variant: number,
): AudioTarget {
  return { ttsText: resolveAudioSlot(lemma, slot, variant).ttsText };
}

export function resolveAudioIpa(
  lemma: Lemma,
  slot: string,
  variant: number,
): string | undefined {
  return resolveAudioSlot(lemma, slot, variant).ipa;
}

export function resolveQuestionAudioSlot(
  lemma: Lemma,
  questions: WordQuestions,
  questionIndex: number,
): string | undefined {
  switch (questions.type) {
    case 'simpleQuestion':
      if (lemma.type === 'phrase' && lemma.phrase.kind === 'fixed') {
        return 'head';
      }
      return 'standard';

    case 'singleGenderNounQuestion': {
      const question = questions.questions[questionIndex];
      if (question === undefined || lemma.type !== 'noun') {
        return undefined;
      }

      switch (lemma.declination.gender) {
        case 'male':
          return question === 'singular'
            ? 'declination.maleSingular'
            : 'declination.malePlural';
        case 'female':
          return question === 'singular'
            ? 'declination.femaleSingular'
            : 'declination.femalePlural';
        default:
          return undefined;
      }
    }

    case 'declinationQuestion': {
      const question = questions.questions[questionIndex];
      if (question === undefined) return undefined;
      return lemma.type === 'noun' ? `declination.${question}` : question;
    }

    case 'verbQuestion': {
      const question = questions.questions[questionIndex];
      if (question === undefined) return undefined;
      const root =
        lemma.type === 'phrase' ? 'phrase.conjugation' : 'conjugation';
      if (typeof question === 'string') {
        return question === 'infinitivo'
          ? `${root}.infinitivo`
          : `${root}.gerundio`;
      }
      if (question.type === 'participio') {
        return `${root}.participio.${question.subType}`;
      }
      return `${root}.${question.type}.${question.subType}`;
    }
  }

  return undefined;
}
