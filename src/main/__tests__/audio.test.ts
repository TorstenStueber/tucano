import { createHash } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { Lemma } from '../../shared/dictionary/lemma';
import { getAudioClip } from '../audio';
import { getSettings } from '../settings';
import { getWordList } from '../wordlist';

jest.mock('../settings', () => ({
  getSettings: jest.fn(),
}));

jest.mock('../wordlist', () => ({
  getWordList: jest.fn(),
}));

const mockGetSettings = getSettings as jest.MockedFunction<typeof getSettings>;
const mockGetWordList = getWordList as jest.MockedFunction<typeof getWordList>;

function getIbmCacheFilePath(directory: string, ttsText: string): string {
  const hash = createHash('sha256')
    .update(
      JSON.stringify({
        provider: 'ibm',
        model: 'ibm-watson-tts',
        voice: 'pt-BR_LucasNatural',
        languageCode: 'pt-BR',
        ttsText,
      }),
    )
    .digest('hex')
    .slice(0, 16);
  return path.join(directory, 'audio', hash.slice(0, 2), `${hash}.mp3`);
}

function writeCachedAudio(filePath: string, contents: string): void {
  mkdirSync(path.dirname(filePath), { recursive: true });
  writeFileSync(filePath, contents);
}

const word: Lemma = {
  word: 'ser',
  wordId: 5,
  type: 'preposition',
  standard: 'ser',
  english: ['to be'],
  german: ['sein'],
  pronunciation: {
    ipa: '/ˈse(ʁ)/',
    region: 'BR',
    source: 'kaikki',
    sourceVersion: '2026-12',
    confidence: 'high',
    origin: 'machine',
  },
};

const verb: Lemma = {
  word: 'ser',
  wordId: 6,
  type: 'verb',
  english: ['to be'],
  german: ['sein'],
  pronunciation: word.pronunciation,
  conjugation: {
    conjugationForm: 'irregular',
    infinitivo: 'ser',
    indicativoPresente: {
      eu: 'sou',
      ele: 'é',
    },
  },
  formPronunciation: {
    conjugation: {
      indicativoPresente: {
        eu: '/ˈsow/',
      },
    },
  },
};

describe('audio clips', () => {
  let directory: string;

  beforeEach(() => {
    mockGetSettings.mockReset();
    mockGetWordList.mockReset();

    directory = mkdtempSync(path.join(tmpdir(), 'tucano-audio-'));
    mockGetSettings.mockReturnValue({ dataDirectory: directory });
    mockGetWordList.mockResolvedValue([word, verb]);
  });

  afterEach(() => {
    rmSync(directory, { recursive: true, force: true });
  });

  it('reads a cached headword clip', async () => {
    writeCachedAudio(getIbmCacheFilePath(directory, '/ˈseʁ/'), 'fake-mp3');

    const clip = await getAudioClip({ wordId: 5, slot: 'head', variant: 0 });

    expect(clip).toEqual({
      dataUrl: `data:audio/mpeg;base64,${Buffer.from('fake-mp3').toString(
        'base64',
      )}`,
    });
  });

  it('reuses one clip when different slots have the same TTS input', async () => {
    writeCachedAudio(getIbmCacheFilePath(directory, '/ˈseʁ/'), 'fake-mp3');

    const head = await getAudioClip({ wordId: 5, slot: 'head', variant: 0 });
    const standard = await getAudioClip({
      wordId: 5,
      slot: 'standard',
      variant: 0,
    });

    expect(standard.dataUrl).toBe(head.dataUrl);
  });

  it('uses stored form IPA for conjugation slots', async () => {
    writeCachedAudio(getIbmCacheFilePath(directory, '/ˈsow/'), 'fake-mp3');

    const clip = await getAudioClip({
      wordId: 6,
      slot: 'conjugation.indicativoPresente.eu',
      variant: 0,
    });

    expect(clip.dataUrl).toContain(Buffer.from('fake-mp3').toString('base64'));
  });

  it('falls back to spelling for forms without stored IPA', async () => {
    writeCachedAudio(getIbmCacheFilePath(directory, 'é'), 'fake-mp3');

    const clip = await getAudioClip({
      wordId: 6,
      slot: 'conjugation.indicativoPresente.ele',
      variant: 0,
    });

    expect(clip.dataUrl).toContain(Buffer.from('fake-mp3').toString('base64'));
  });

  it('rejects a target with no pre-generated clip', async () => {
    await expect(
      getAudioClip({ wordId: 5, slot: 'head', variant: 0 }),
    ).rejects.toThrow(/No pre-generated audio clip/);
    expect(existsSync(path.join(directory, 'audio'))).toBe(false);
  });

  it('requires a data directory', async () => {
    mockGetSettings.mockReturnValue({});

    await expect(
      getAudioClip({ wordId: 5, slot: 'head', variant: 0 }),
    ).rejects.toThrow(/No data directory is configured/);
  });
});
