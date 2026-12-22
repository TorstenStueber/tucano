import { createHash } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmdirSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { cleanIbmMp3Buffer, isUncleanedIbmMp3 } from './ibmAudioCleanup.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const WORDLIST = join(ROOT, 'src/main/wordlist/dictionary/wordList.json');
const SETTINGS = join(
  process.env.TUCANO_SETTINGS_FILE ??
    (process.platform === 'darwin'
      ? join(
          homedir(),
          'Library',
          'Application Support',
          'tucano',
          'settings.json',
        )
      : process.platform === 'win32'
      ? join(
          process.env.APPDATA ?? join(homedir(), 'AppData', 'Roaming'),
          'tucano',
          'settings.json',
        )
      : join(
          process.env.XDG_CONFIG_HOME ?? join(homedir(), '.config'),
          'tucano',
          'settings.json',
        )),
);
const CREDENTIALS =
  process.env.IBM_TTS_CREDENTIALS ??
  join(homedir(), '.config', 'tucano', 'ibm-tts-standard.json');

const PROVIDER = 'ibm';
const MODEL = 'ibm-watson-tts';
const VOICE = 'pt-BR_LucasNatural';
const LANGUAGE = 'pt-BR';
const ENTRY_LIMIT = 20000;
const ENTRY_CHUNK_SIZE = 500;
const CONCURRENCY = Number(process.env.IBM_TTS_CONCURRENCY ?? 8);
const args = process.argv.slice(2);
const DRY_RUN = args.includes('--dry-run');
const DELETE_MODELS = args.includes('--delete-models');
const FORCE = args.includes('--force');
const PRUNE = args.includes('--prune');
const limitArg = args.find((arg) => arg.startsWith('--limit='));
const LIMIT = limitArg === undefined ? undefined : Number(limitArg.slice(8));
const wordIdArg = args.find((arg) => arg.startsWith('--word-id='));
const WORD_ID =
  wordIdArg === undefined ? undefined : Number(wordIdArg.slice(10));
if (LIMIT !== undefined && (!Number.isInteger(LIMIT) || LIMIT < 1)) {
  throw new Error('--limit must be a positive integer.');
}
if (WORD_ID !== undefined && (!Number.isInteger(WORD_ID) || WORD_ID < 1)) {
  throw new Error('--word-id must be a positive integer.');
}
if (!Number.isInteger(CONCURRENCY) || CONCURRENCY < 1) {
  throw new Error('IBM_TTS_CONCURRENCY must be a positive integer.');
}
if (PRUNE && (LIMIT !== undefined || WORD_ID !== undefined)) {
  throw new Error('--prune cannot be combined with --limit or --word-id.');
}

const log = (...args) => console.log(new Date().toISOString(), ...args);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const normalize = (value) => value.trim().replace(/[()]/g, '');

function hashFor(text) {
  return createHash('sha256')
    .update(
      JSON.stringify({
        provider: PROVIDER,
        model: MODEL,
        voice: VOICE,
        languageCode: LANGUAGE,
        ttsText: text,
      }),
    )
    .digest('hex')
    .slice(0, 16);
}

function prepareIpa(ipa) {
  // IBM's IPA validator rejects some nasal-glide combinations. Its output is
  // identical when the nasalization is moved to the preceding vowel, so
  // normalize j̃/w̃ to a nasal vowel plus an oral glide. IBM also uses ɐ̃ for
  // nasal a rather than the precomposed ã.
  const decomposed = ipa
    .replace(/‿/g, '')
    .replace(/ʷ/g, 'w')
    .replace(/͡/g, '')
    .normalize('NFD');
  return decomposed
    .replace(/([aeiouɐɛɔ])\u0303([jw])\u0303/g, '$1\u0303$2')
    .replace(/([aeiouɐɛɔ])([jw])\u0303/g, '$1\u0303$2')
    .replace(/a\u0303/g, 'ɐ\u0303')
    .normalize('NFC')
    .trim();
}

function escapeXmlAttribute(value) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function tokenForIndex(index) {
  if (index >= 26 ** 4) {
    throw new Error('Target index exceeds the four-letter token capacity.');
  }
  let value = index;
  let suffix = '';
  for (let position = 0; position < 4; position += 1) {
    suffix = String.fromCharCode(97 + (value % 26)) + suffix;
    value = Math.floor(value / 26);
  }
  return `tz${suffix}`;
}

const settings = JSON.parse(readFileSync(SETTINGS, 'utf8'));
const dataDirectory =
  process.env.TUCANO_DATA_DIRECTORY ?? settings.dataDirectory;
if (!dataDirectory) {
  throw new Error('Missing data directory in app settings.');
}
const audioDirectory = join(dataDirectory, 'audio');
mkdirSync(audioDirectory, { recursive: true });

const credentials = JSON.parse(readFileSync(CREDENTIALS, 'utf8'));
const apiKey = credentials.apiKey;
const baseUrl = credentials.url?.replace(/\/+$/, '');
if (typeof apiKey !== 'string' || apiKey.length === 0) {
  throw new Error('Missing IBM Text to Speech API key in credentials file.');
}
if (typeof baseUrl !== 'string' || !/^https:\/\//.test(baseUrl)) {
  throw new Error('Missing IBM Text to Speech URL in credentials file.');
}
const auth = `Basic ${Buffer.from(`apikey:${apiKey}`).toString('base64')}`;

const wordList = JSON.parse(readFileSync(WORDLIST, 'utf8'));
const wordsById = new Map(wordList.map((entry) => [entry.wordId, entry]));
const targetSet = new Set();
function walkStrings(value, callback) {
  if (typeof value === 'string') {
    callback(value);
  } else if (Array.isArray(value)) {
    for (const item of value) walkStrings(item, callback);
  } else if (value && typeof value === 'object') {
    for (const item of Object.values(value)) walkStrings(item, callback);
  }
}
for (const entry of wordList) {
  if (WORD_ID !== undefined && entry.wordId !== WORD_ID) continue;
  const headIpa = entry.pronunciation?.ipa ?? entry.generatedPronunciation?.ipa;
  if (!headIpa) {
    throw new Error(`Missing headword IPA for ${entry.wordId} ${entry.word}`);
  }
  targetSet.add(normalize(headIpa));
  if (entry.formPronunciation) {
    walkStrings(entry.formPronunciation, (value) => {
      targetSet.add(normalize(value));
    });
  }
  if (entry.variantPronunciation) {
    for (const ipa of Object.values(entry.variantPronunciation)) {
      targetSet.add(normalize(ipa));
    }
  }
  if (entry.type === 'phrase' && entry.phrase?.kind === 'verbal') {
    const verb = wordsById.get(entry.phrase.verbWordId);
    if (verb === undefined || verb.type !== 'verb') {
      throw new Error(
        `Phrase ${entry.wordId} references missing verb ${entry.phrase.verbWordId}`,
      );
    }
    const verbForms = { ...verb.conjugation };
    delete verbForms.conjugationForm;
    walkStrings(verbForms, (value) => {
      const text = `${value}${entry.phrase.separator}${entry.phrase.suffix}`;
      if (text !== entry.word) targetSet.add(normalize(text));
    });
  }
}
if (WORD_ID !== undefined && targetSet.size === 0) {
  throw new Error(`No word-list entry found with wordId ${WORD_ID}.`);
}

const targets = [...targetSet].sort((left, right) =>
  left < right ? -1 : left > right ? 1 : 0,
);
const items = targets.map((text, index) => {
  const hash = hashFor(text);
  return {
    text,
    index,
    token: tokenForIndex(index),
    hash,
    isIpa: text.startsWith('/') && text.endsWith('/'),
    filePath: join(audioDirectory, hash.slice(0, 2), `${hash}.mp3`),
  };
});
const pending = items.filter((item) => {
  if (FORCE) return true;
  if (!existsSync(item.filePath)) return true;
  try {
    if (statSync(item.filePath).size === 0) return true;
    return isUncleanedIbmMp3(item.filePath);
  } catch {
    return true;
  }
});
const workItems = LIMIT === undefined ? pending : pending.slice(0, LIMIT);

function listAudioFiles(directory) {
  const files = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const entryPath = join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...listAudioFiles(entryPath));
    } else if (entry.isFile() && entry.name.endsWith('.mp3')) {
      files.push(entryPath);
    }
  }
  return files;
}

function pruneUnreferenced(dryRun) {
  const referencedHashes = new Set(items.map((item) => item.hash));
  let removed = 0;
  let bytes = 0;
  for (const filePath of listAudioFiles(audioDirectory)) {
    if (referencedHashes.has(basename(filePath, '.mp3'))) continue;

    bytes += statSync(filePath).size;
    if (!dryRun) unlinkSync(filePath);
    removed += 1;
  }

  if (!dryRun) {
    for (const entry of readdirSync(audioDirectory, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const directoryPath = join(audioDirectory, entry.name);
      if (readdirSync(directoryPath).length === 0) {
        rmdirSync(directoryPath);
      }
    }
  }

  log(
    'Prune',
    JSON.stringify({
      dryRun,
      removed,
      bytes,
      referenced: referencedHashes.size,
    }),
  );
  return removed;
}

log(
  'Plan',
  JSON.stringify({
    targets: items.length,
    pending: pending.length,
    working: workItems.length,
    dryRun: DRY_RUN,
    force: FORCE,
    wordId: WORD_ID,
    deleteModels: DELETE_MODELS,
    prune: PRUNE,
    dataDirectory,
    voice: VOICE,
    concurrency: CONCURRENCY,
  }),
);

if (DRY_RUN) {
  if (PRUNE) pruneUnreferenced(true);
  process.exit(0);
}

if (workItems.length === 0) {
  log('Nothing to do.');
  if (PRUNE) pruneUnreferenced(false);
  process.exit(0);
}

const modelGroups = new Map();
for (const item of workItems) {
  const groupIndex = Math.floor(item.index / ENTRY_LIMIT);
  const group = modelGroups.get(groupIndex);
  if (group === undefined) {
    modelGroups.set(groupIndex, [item]);
  } else {
    group.push(item);
  }
}

let temporaryFileCounter = 0;
function writeFileAtomically(filePath, buffer) {
  mkdirSync(dirname(filePath), { recursive: true });
  temporaryFileCounter += 1;
  const temporaryPath = `${filePath}.${process.pid}.${temporaryFileCounter}.tmp`;
  writeFileSync(temporaryPath, buffer);
  renameSync(temporaryPath, filePath);
}

async function responseError(label, response) {
  let rawBody;
  try {
    rawBody = await response.text();
  } catch {
    rawBody = '';
  }
  let message = rawBody;
  try {
    const payload = JSON.parse(rawBody);
    if (typeof payload?.message === 'string') message = payload.message;
    else if (typeof payload?.error === 'string') message = payload.error;
  } catch {
    // Use the raw response.
  }
  return new Error(
    `[${label}] HTTP ${response.status}: ${message.slice(0, 1000)}`,
  );
}

async function requestWithRetry(label, url, options) {
  for (let attempt = 1; attempt <= 7; attempt += 1) {
    let response;
    try {
      response = await fetch(url, options);
    } catch (error) {
      if (attempt === 7) throw error;
      const wait = Math.min(120, 5 * 2 ** (attempt - 1));
      log(`[${label}] network error; retrying in ${wait}s`);
      await sleep(wait * 1000);
      continue;
    }
    if (response.ok) return response;
    if (response.status !== 429 && response.status < 500) {
      throw await responseError(label, response);
    }
    if (attempt === 7) {
      throw await responseError(label, response);
    }
    const retryAfter = Number(response.headers.get('retry-after'));
    const wait =
      Number.isFinite(retryAfter) && retryAfter > 0
        ? Math.min(120, retryAfter)
        : Math.min(120, 5 * 2 ** (attempt - 1));
    log(`[${label}] HTTP ${response.status}; retrying in ${wait}s`);
    await sleep(wait * 1000);
  }
  throw new Error(`[${label}] request failed`);
}

async function createModel(modelName) {
  const response = await requestWithRetry(
    `create-model:${modelName}`,
    `${baseUrl}/v1/customizations`,
    {
      method: 'POST',
      headers: {
        Authorization: auth,
        'Content-Type': 'application/json',
        'X-Watson-Learning-Opt-Out': 'true',
      },
      body: JSON.stringify({
        name: modelName,
        language: LANGUAGE,
        description: 'Tucano IPA token model',
      }),
    },
  );
  const payload = await response.json();
  if (typeof payload?.customization_id !== 'string') {
    throw new Error(`[create-model:${modelName}] missing customization_id`);
  }
  return payload.customization_id;
}

async function addWords(modelId, items) {
  const ipaItems = items.filter((item) => item.isIpa);
  if (ipaItems.length === 0) return;

  for (let index = 0; index < ipaItems.length; index += ENTRY_CHUNK_SIZE) {
    const chunk = ipaItems.slice(index, index + ENTRY_CHUNK_SIZE);
    await requestWithRetry(
      `add-words:${modelId}:${index}`,
      `${baseUrl}/v1/customizations/${encodeURIComponent(modelId)}/words`,
      {
        method: 'POST',
        headers: {
          Authorization: auth,
          'Content-Type': 'application/json',
          'X-Watson-Learning-Opt-Out': 'true',
        },
        body: JSON.stringify({
          words: chunk.map((item) => {
            const inner =
              item.text.startsWith('/') && item.text.endsWith('/')
                ? item.text.slice(1, -1)
                : item.text;
            return {
              word: item.token,
              translation: `<phoneme alphabet="ipa" ph="${escapeXmlAttribute(
                prepareIpa(inner),
              )}"></phoneme>`,
            };
          }),
        }),
      },
    );
    log(
      `[add-words:${modelId}] ${Math.min(
        index + chunk.length,
        ipaItems.length,
      )}/${ipaItems.length}`,
    );
  }
}

async function synthesizeItem(modelId, item) {
  const text = item.isIpa ? item.token : item.text;
  const response = await requestWithRetry(
    `synthesize:${text}`,
    `${baseUrl}/v1/synthesize?voice=${encodeURIComponent(
      VOICE,
    )}&customization_id=${encodeURIComponent(modelId)}`,
    {
      method: 'POST',
      headers: {
        Authorization: auth,
        'Content-Type': 'application/json',
        Accept: 'audio/mp3',
        'X-Watson-Learning-Opt-Out': 'true',
      },
      body: JSON.stringify({ text }),
    },
  );
  const audio = Buffer.from(await response.arrayBuffer());
  if (audio.length === 0) {
    throw new Error(`[synthesize:${text}] empty audio`);
  }
  let cleaned;
  try {
    cleaned = cleanIbmMp3Buffer(audio);
  } catch (error) {
    throw new Error(
      `[clean:${text}] ${
        error instanceof Error ? error.message : String(error)
      }`,
    );
  }
  writeFileAtomically(item.filePath, cleaned);
}

async function deleteModel(modelId) {
  await requestWithRetry(
    `delete-model:${modelId}`,
    `${baseUrl}/v1/customizations/${encodeURIComponent(modelId)}`,
    {
      method: 'DELETE',
      headers: {
        Authorization: auth,
        'X-Watson-Learning-Opt-Out': 'true',
      },
    },
  );
}

async function runPool(groupItems, modelId, progress) {
  let next = 0;
  const workers = Array.from(
    { length: Math.min(CONCURRENCY, groupItems.length) },
    async () => {
      while (true) {
        const index = next;
        next += 1;
        if (index >= groupItems.length) return;
        const item = groupItems[index];
        await synthesizeItem(modelId, item);
        progress.done += 1;
        if (progress.done % 1000 === 0) {
          log(`[synthesize] ${progress.done}/${progress.total} complete`);
        }
      }
    },
  );
  await Promise.all(workers);
}

const stamp = new Date()
  .toISOString()
  .replace(/[^0-9]/g, '')
  .slice(0, 14);
const progress = { done: 0, total: workItems.length };
const modelSummary = [];

for (const [groupIndex, groupItems] of [...modelGroups.entries()].sort(
  (left, right) => left[0] - right[0],
)) {
  const modelName = `tucano-ibm-${stamp}-${groupIndex}`;
  const modelId = await createModel(modelName);
  log(
    'Created model',
    JSON.stringify({ modelName, modelId, entries: groupItems.length }),
  );
  modelSummary.push({ modelName, modelId, entries: groupItems.length });

  await addWords(modelId, groupItems);
  await sleep(1000);
  await runPool(groupItems, modelId, progress);

  if (DELETE_MODELS) {
    await deleteModel(modelId);
    log('Deleted model', modelId);
  }
}

log(
  'Complete',
  JSON.stringify({
    processed: progress.done,
    total: progress.total,
    models: modelSummary,
  }),
);
const pruned = PRUNE ? pruneUnreferenced(false) : 0;
const summaryPath = join(
  process.env.TUCANO_AUDIO_BATCH_DIR ?? '/tmp',
  `tucano-ibm-batch-${stamp}.json`,
);
writeFileSync(
  summaryPath,
  `${JSON.stringify(
    {
      targets: items.length,
      processed: progress.done,
      models: modelSummary,
      pruned,
    },
    null,
    2,
  )}\n`,
);
log('Summary', summaryPath);
