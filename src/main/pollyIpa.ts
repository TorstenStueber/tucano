// Polly's pt-BR phoneme inventory is a subset of the IPA. Some IPA symbols
// are unsupported and would otherwise be silently interpreted as a different
// phone (for example, ʁ became an alveolar tap in testing).
//
// The mappings below preserve standard Brazilian Portuguese phonemic
// contrasts. A few are necessarily approximate because Polly has no matching
// symbol:
// - ʁ (voiced uvular fricative) → χ (Polly's voiceless uvular fricative)
// - ɐ (near-open central vowel) → a (open front vowel, the only low a phone)
// - nasal glides w̃/j̃ → w/j (the preceding vowel already carries nasality)
//
// ɡ → g is the same IPA consonant written with the other Unicode glyph.
// ʷ → w preserves the /kw/ sequence, and the linking mark is not a phoneme.

const POLLY_PT_BR_IPA_CHARACTERS = new Set([
  'a',
  'e',
  'ɛ',
  'i',
  'o',
  'ɔ',
  'u',
  'p',
  'b',
  't',
  'd',
  'k',
  'g',
  'f',
  'v',
  's',
  'z',
  'ʃ',
  'ʒ',
  'm',
  'n',
  'ɲ',
  'l',
  'ʎ',
  'ɾ',
  'χ',
  'j',
  'w',
  '\u0303',
  '\u0361',
  'ˈ',
  'ˌ',
  '.',
  ' ',
]);

export function toPollyIpa(ipa: string): string {
  let text = ipa.trim();
  if (text.startsWith('/') && text.endsWith('/')) {
    text = text.slice(1, -1);
  }

  text = text
    .normalize('NFD')
    .replace(/[()]/g, '')
    .replaceAll('ʁ', 'χ')
    .replaceAll('ɐ', 'a')
    .replaceAll('ɡ', 'g')
    .replaceAll('ʷ', 'w')
    .replaceAll('\u203f', '')
    .replace(/([wj])\u0303/gu, '$1');

  const unsupported = [
    ...new Set(
      [...text].filter(
        (character) => !POLLY_PT_BR_IPA_CHARACTERS.has(character),
      ),
    ),
  ];
  if (unsupported.length > 0) {
    throw new Error(
      `Unsupported IPA symbols for Polly pt-BR: ${unsupported.join(' ')}`,
    );
  }

  return text;
}
