import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

import {
  AudioClipRequest,
  AudioClipResult,
  AudioTarget,
  resolveAudioTarget,
} from '../shared/audio';
import { Lemma } from '../shared/dictionary/lemma';
import { getSettings } from './settings';
import { getWordList } from './wordlist';

const AUDIO_DIRECTORY = 'audio';
const CACHE_HASH_LENGTH = 16;

// Must match the cache identity used by scripts/generateAudioIbm.mjs.
const IBM_AUDIO_CACHE_IDENTITY = {
  provider: 'ibm',
  model: 'ibm-watson-tts',
  voice: 'pt-BR_LucasNatural',
  languageCode: 'pt-BR',
} as const;

let lemmaMapPromise: Promise<Map<number, Lemma>> | undefined;

function validateRequest(request: AudioClipRequest): void {
  if (!Number.isInteger(request.wordId) || request.wordId <= 0) {
    throw new Error(`Invalid word id: ${request.wordId}`);
  }
  if (typeof request.slot !== 'string' || request.slot.length === 0) {
    throw new Error('Invalid audio slot.');
  }
  if (!Number.isInteger(request.variant) || request.variant < 0) {
    throw new Error(`Invalid audio variant: ${request.variant}`);
  }
}

async function getLemmaMap(): Promise<Map<number, Lemma>> {
  if (lemmaMapPromise === undefined) {
    lemmaMapPromise = getWordList().then(
      (wordList) => new Map(wordList.map((word) => [word.wordId, word])),
    );
  }
  return lemmaMapPromise;
}

function getAudioDirectory(): string {
  const { dataDirectory } = getSettings();
  if (dataDirectory === undefined) {
    throw new Error('No data directory is configured in Settings.');
  }
  return path.join(dataDirectory, AUDIO_DIRECTORY);
}

function getCacheHash(target: AudioTarget): string {
  return createHash('sha256')
    .update(
      JSON.stringify({
        ...IBM_AUDIO_CACHE_IDENTITY,
        ttsText: target.ttsText,
      }),
    )
    .digest('hex')
    .slice(0, CACHE_HASH_LENGTH);
}

function getCacheFilePath(target: AudioTarget): string {
  const hash = getCacheHash(target);
  return path.join(getAudioDirectory(), hash.slice(0, 2), `${hash}.mp3`);
}

function readCachedClip(filePath: string): AudioClipResult | undefined {
  if (!existsSync(filePath)) {
    return undefined;
  }

  const audio = readFileSync(filePath);
  if (audio.length === 0) {
    return undefined;
  }

  return {
    dataUrl: `data:audio/mpeg;base64,${audio.toString('base64')}`,
  };
}

export async function getAudioClip(
  request: AudioClipRequest,
): Promise<AudioClipResult> {
  validateRequest(request);

  const lemma = (await getLemmaMap()).get(request.wordId);
  if (lemma === undefined) {
    throw new Error(`No word with id ${request.wordId}.`);
  }

  const target = resolveAudioTarget(lemma, request.slot, request.variant);
  const cached = readCachedClip(getCacheFilePath(target));
  if (cached !== undefined) {
    return cached;
  }

  throw new Error('No pre-generated audio clip is available for this target.');
}
