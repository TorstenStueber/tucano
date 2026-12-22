import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const WORD_LIST_PATH = join(ROOT, 'src/main/wordlist/dictionary/wordList.json');
const METADATA_PATH = join(ROOT, 'src/main/wordlist/dictionary/wordMetadata.json');
const EXAMPLES_PATH = join(
  ROOT,
  'src/main/wordlist/dictionary/exampleSentences.json',
);
const USAGE_PATH = join(ROOT, 'data/usage.json');

const EXPECTED_WORDS = 19616;
const EXPECTED_METADATA = 199;
const EXPECTED_EXAMPLES = 19616;
const EXPECTED_SENTENCES = 39232;
const EXPECTED_TYPES = [
  'noun',
  'verb',
  'adjective',
  'adverb',
  'numeral',
  'preposition',
  'interjection',
  'determiner',
  'simplePronoun',
  'conjunction',
  'fullPronoun',
  'pluralPronoun',
  'invariantDeterminer',
  'pluralDeterminer',
  'phrase',
];
const METADATA_KEYS = new Set([
  'wordId',
  'aliases',
  'searchAliases',
  'contextualAliases',
  'otherReadingIds',
  'usageReferenceIds',
  'usageNotes',
  'guidance',
]);

const errors = [];
const summary = {};
function check(condition, message) {
  if (!condition) errors.push(message);
}

function isNonEmptyStringArray(value) {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every((item) => typeof item === 'string' && item.trim().length > 0)
  );
}

const words = JSON.parse(readFileSync(WORD_LIST_PATH, 'utf8'));
const metadata = JSON.parse(readFileSync(METADATA_PATH, 'utf8'));

check(Array.isArray(words), 'Dictionary must be an array.');
check(Array.isArray(metadata), 'Metadata must be an array.');
check(words.length === EXPECTED_WORDS, `Expected ${EXPECTED_WORDS} words.`);
check(
  metadata.length === EXPECTED_METADATA,
  `Expected ${EXPECTED_METADATA} metadata entries.`,
);

const typeCounts = {};
for (const [index, word] of words.entries()) {
  const expectedId = index + 1;
  check(word.wordId === expectedId, `Word id mismatch at index ${index}.`);
  check(
    typeof word.word === 'string' && word.word.trim().length > 0,
    `Missing headword for word ${word.wordId}.`,
  );
  check(
    EXPECTED_TYPES.includes(word.type),
    `Unknown word type ${word.type} for word ${word.wordId}.`,
  );
  check(
    isNonEmptyStringArray(word.english),
    `Empty English translations for word ${word.wordId}.`,
  );
  check(
    isNonEmptyStringArray(word.german),
    `Empty German translations for word ${word.wordId}.`,
  );
  const pronunciationCount =
    Number(word.pronunciation !== undefined) +
    Number(word.generatedPronunciation !== undefined);
  check(
    pronunciationCount === 1,
    `Word ${word.wordId} must have one headword pronunciation.`,
  );
  typeCounts[word.type] = (typeCounts[word.type] ?? 0) + 1;

  if (word.type === 'phrase') {
    check(
      word.phrase?.kind === 'fixed' || word.phrase?.kind === 'verbal',
      `Invalid phrase data for word ${word.wordId}.`,
    );
    if (word.phrase?.kind === 'fixed') {
      check(
        typeof word.phrase.text === 'string' &&
          word.phrase.text.trim().length > 0,
        `Missing fixed phrase text for word ${word.wordId}.`,
      );
    }
    if (word.phrase?.kind === 'verbal') {
      const verb = words[word.phrase.verbWordId - 1];
      check(
        verb?.type === 'verb',
        `Verbal phrase ${word.wordId} does not reference a verb.`,
      );
    }
  }
}

const expectedTypeSet = new Set(EXPECTED_TYPES);
for (const type of EXPECTED_TYPES) {
  check(
    typeCounts[type] !== undefined,
    `Expected at least one word of type ${type}.`,
  );
}
for (const type of Object.keys(typeCounts)) {
  check(expectedTypeSet.has(type), `Unexpected word type ${type}.`);
}
check(typeCounts.phrase === 9, 'The dictionary must contain nine phrases.');

const metadataIds = new Set();
const metadataFields = {};
for (const entry of metadata) {
  check(
    typeof entry === 'object' && entry !== null && !Array.isArray(entry),
    'Metadata entries must be objects.',
  );
  check(
    Number.isInteger(entry.wordId) &&
      entry.wordId >= 1 &&
      entry.wordId <= words.length,
    `Invalid metadata word id ${String(entry.wordId)}.`,
  );
  check(
    !metadataIds.has(entry.wordId),
    `Duplicate metadata for word ${String(entry.wordId)}.`,
  );
  metadataIds.add(entry.wordId);

  for (const key of Object.keys(entry)) {
    check(
      METADATA_KEYS.has(key),
      `Unexpected metadata field ${key} for word ${entry.wordId}.`,
    );
  }

  for (const key of [
    'aliases',
    'searchAliases',
    'contextualAliases',
    'otherReadingIds',
    'usageReferenceIds',
    'usageNotes',
  ]) {
    if (entry[key] !== undefined) {
      metadataFields[key] = (metadataFields[key] ?? 0) + 1;
    }
  }
  if (entry.guidance !== undefined) {
    metadataFields.guidance = (metadataFields.guidance ?? 0) + 1;
  }

  for (const key of ['aliases', 'searchAliases']) {
    if (entry[key] !== undefined) {
      check(
        isNonEmptyStringArray(entry[key]),
        `Invalid metadata ${key} for word ${entry.wordId}.`,
      );
    }
  }
  for (const key of ['otherReadingIds', 'usageReferenceIds']) {
    if (entry[key] !== undefined) {
      check(
        Array.isArray(entry[key]) &&
          entry[key].every(
            (id) => Number.isInteger(id) && id >= 1 && id <= words.length,
          ),
        `Invalid metadata ${key} for word ${entry.wordId}.`,
      );
    }
  }
  for (const alias of entry.contextualAliases ?? []) {
    check(
      typeof alias.form === 'string' &&
        alias.form.trim().length > 0 &&
        typeof alias.condition === 'string' &&
        alias.condition.trim().length > 0,
      `Invalid contextual alias for word ${entry.wordId}.`,
    );
  }
  for (const note of entry.usageNotes ?? []) {
    check(
      typeof note.usage === 'string' &&
        typeof note.en === 'string' &&
        typeof note.de === 'string' &&
        note.usage.trim().length > 0 &&
        note.en.trim().length > 0 &&
        note.de.trim().length > 0,
      `Invalid usage note for word ${entry.wordId}.`,
    );
  }
}

function collectForms(value, path, forms) {
  if (typeof value === 'string') {
    forms.push(path);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectForms(item, path, forms);
    return;
  }
  if (value !== null && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      if (['gender', 'number', 'conjugationForm'].includes(key)) continue;
      collectForms(child, path ? `${path}.${key}` : key, forms);
    }
  }
}

function getPath(value, path) {
  let current = value;
  for (const part of path.split('.')) {
    if (current === null || typeof current !== 'object') return undefined;
    current = current[part];
  }
  return current;
}

for (const word of words) {
  const roots = [];
  if (word.type === 'noun') {
    roots.push(['declination', word.declination]);
  } else if (word.type === 'verb') {
    roots.push(['conjugation', word.conjugation]);
  } else if (
    ['adjective', 'determiner', 'fullPronoun'].includes(word.type)
  ) {
    roots.push([
      '',
      {
        maleSingular: word.maleSingular,
        femaleSingular: word.femaleSingular,
        malePlural: word.malePlural,
        femalePlural: word.femalePlural,
      },
    ]);
  } else if (['pluralPronoun', 'pluralDeterminer'].includes(word.type)) {
    roots.push([
      '',
      {
        malePlural: word.malePlural,
        femalePlural: word.femalePlural,
      },
    ]);
  }

  for (const [root, structure] of roots) {
    const paths = [];
    collectForms(structure, root, paths);
    for (const path of paths) {
      const pronunciation = getPath(word.formPronunciation, path);
      check(
        typeof pronunciation === 'string' ||
          isNonEmptyStringArray(pronunciation),
        `Missing form pronunciation ${path} for word ${word.wordId}.`,
      );
    }
  }
}

function readExamples() {
  if (!existsSync(EXAMPLES_PATH)) return [];
  return JSON.parse(readFileSync(EXAMPLES_PATH, 'utf8'));
}

const examples = readExamples();
check(Array.isArray(examples), 'Example sentences must be an array.');
check(
  examples.length === EXPECTED_EXAMPLES,
  `Expected ${EXPECTED_EXAMPLES} example entries.`,
);
let sentenceCount = 0;
for (const [index, entry] of examples.entries()) {
  check(
    Number.isInteger(entry.wordId) && entry.wordId === index + 1,
    `Invalid example word id at index ${index}.`,
  );
  check(
    Array.isArray(entry.examples) && entry.examples.length === 2,
    `Expected two examples for word ${entry.wordId}.`,
  );
  for (const example of entry.examples ?? []) {
    sentenceCount += 1;
    check(
      typeof example === 'object' &&
        example !== null &&
        typeof example.sentence === 'string' &&
        example.sentence.trim().length > 0 &&
        example.sentence.split('...').length === 2 &&
        !example.sentence.includes('....') &&
        typeof example.answer === 'string' &&
        example.answer.trim().length > 0,
      `Invalid example for word ${entry.wordId}.`,
    );
  }
}
check(
  sentenceCount === EXPECTED_SENTENCES,
  `Expected ${EXPECTED_SENTENCES} example sentences, got ${sentenceCount}.`,
);

if (existsSync(USAGE_PATH)) {
  const usage = JSON.parse(readFileSync(USAGE_PATH, 'utf8'));
  for (const [key, value] of Object.entries(usage)) {
    const wordId = Number(key);
    check(
      /^[1-9]\d*$/.test(key) &&
        wordId >= 1 &&
        wordId <= words.length &&
        typeof value === 'string',
      `Invalid usage annotation for word ${key}.`,
    );
  }
  summary.usageAnnotations = Object.keys(usage).length;
}

if (errors.length > 0) {
  console.error(`Word list validation failed (${errors.length} errors):`);
  for (const error of errors) console.error(`- ${error}`);
  process.exitCode = 1;
} else {
  summary.words = words.length;
  summary.types = typeCounts;
  summary.metadata = metadata.length;
  summary.metadataFields = metadataFields;
  summary.examples = examples.length;
  summary.exampleSentences = sentenceCount;
  console.log(JSON.stringify(summary, null, 2));
}
