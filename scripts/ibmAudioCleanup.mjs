import { execFileSync } from 'node:child_process';
import {
  closeSync,
  mkdtempSync,
  openSync,
  readFileSync,
  readSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as lame from '@breezystack/lamejs';

const SAMPLE_RATE = 24000;
const BITRATE_KBPS = 128;
const WINDOW_SAMPLES = 48; // 2 ms
const PRE_ROLL_SAMPLES = 576; // MPEG-2 Layer III encoder delay at 24 kHz
const FADE_IN_SAMPLES = 240; // 10 ms
const QUIET_RMS = 50;
const MIN_BREAK_SECONDS = 0.04;
const MAX_TAIL_TOTAL_SECONDS = 0.08;
const FALLBACK_MIN_BREAK_SECONDS = 0.1;
const FALLBACK_MAX_TAIL_TOTAL_SECONDS = 0.15;

let temporaryFileCounter = 0;
const temporaryDirectory = mkdtempSync(join(tmpdir(), 'tucano-ibm-clean-'));

process.once('exit', () => {
  rmSync(temporaryDirectory, { recursive: true, force: true });
});

/**
 * Raw IBM MP3 responses start with an ID3 tag. Clips cleaned by this helper
 * are plain MPEG frames. This is used to find old/lazily generated clips that
 * still need regeneration.
 */
export function isUncleanedIbmMp3(filePath) {
  const descriptor = openSync(filePath, 'r');
  try {
    const header = Buffer.alloc(3);
    const bytesRead = readSync(descriptor, header, 0, 3, 0);
    return bytesRead === 3 && header.toString('ascii') === 'ID3';
  } finally {
    closeSync(descriptor);
  }
}

function parsePcmWav(buffer) {
  if (
    buffer.length < 12 ||
    buffer.toString('ascii', 0, 4) !== 'RIFF' ||
    buffer.toString('ascii', 8, 12) !== 'WAVE'
  ) {
    throw new Error('Decoded IBM audio is not a WAV file.');
  }

  let offset = 12;
  let channels;
  let sampleRate;
  let bitsPerSample;
  let pcm;
  while (offset + 8 <= buffer.length) {
    const chunkId = buffer.toString('ascii', offset, offset + 4);
    const chunkSize = buffer.readUInt32LE(offset + 4);
    const chunkStart = offset + 8;
    const chunkEnd = chunkStart + chunkSize;
    if (chunkEnd > buffer.length) {
      throw new Error('Decoded IBM WAV has a truncated chunk.');
    }
    if (chunkId === 'fmt ' && chunkSize >= 16) {
      channels = buffer.readUInt16LE(chunkStart + 2);
      sampleRate = buffer.readUInt32LE(chunkStart + 4);
      bitsPerSample = buffer.readUInt16LE(chunkStart + 14);
    } else if (chunkId === 'data' && pcm === undefined) {
      pcm = buffer.subarray(chunkStart, chunkEnd);
    }
    offset = chunkEnd + (chunkSize % 2);
  }

  if (
    channels !== 1 ||
    sampleRate !== SAMPLE_RATE ||
    bitsPerSample !== 16 ||
    !pcm
  ) {
    throw new Error(
      `Unexpected IBM WAV format: ${channels}ch ${sampleRate}Hz ${bitsPerSample}bit`,
    );
  }

  const samples = new Int16Array(Math.floor(pcm.length / 2));
  for (let index = 0; index < samples.length; index += 1) {
    samples[index] = pcm.readInt16LE(index * 2);
  }
  return samples;
}

function findQuietBreak(runs, minBreakSeconds, maxTailSeconds) {
  let activeBefore = false;
  for (let index = 0; index < runs.length; index += 1) {
    const run = runs[index];
    if (!run.quiet) {
      activeBefore = true;
      continue;
    }

    const gap = ((run.end - run.start + 1) * WINDOW_SAMPLES) / SAMPLE_RATE;
    if (!activeBefore || gap < minBreakSeconds) continue;

    let totalAfter = 0;
    for (let later = index + 1; later < runs.length; later += 1) {
      if (!runs[later].quiet) {
        totalAfter +=
          ((runs[later].end - runs[later].start + 1) * WINDOW_SAMPLES) /
          SAMPLE_RATE;
      }
    }
    if (totalAfter <= maxTailSeconds) {
      return { run, totalAfter };
    }
  }
  return undefined;
}

function analyze(samples) {
  const frameCount = Math.floor(samples.length / WINDOW_SAMPLES);
  if (frameCount === 0) throw new Error('Decoded IBM audio has no frames.');

  const quietFlags = new Array(frameCount);
  for (let frame = 0; frame < frameCount; frame += 1) {
    let sum = 0;
    const offset = frame * WINDOW_SAMPLES;
    for (let index = 0; index < WINDOW_SAMPLES; index += 1) {
      const value = samples[offset + index];
      sum += value * value;
    }
    quietFlags[frame] = Math.sqrt(sum / WINDOW_SAMPLES) < QUIET_RMS;
  }

  const runs = [];
  let runStart = 0;
  let quiet = quietFlags[0];
  for (let frame = 1; frame < frameCount; frame += 1) {
    if (quietFlags[frame] !== quiet) {
      runs.push({ quiet, start: runStart, end: frame - 1 });
      runStart = frame;
      quiet = quietFlags[frame];
    }
  }
  runs.push({ quiet, start: runStart, end: frameCount - 1 });

  const chosen =
    findQuietBreak(runs, MIN_BREAK_SECONDS, MAX_TAIL_TOTAL_SECONDS) ??
    findQuietBreak(
      runs,
      FALLBACK_MIN_BREAK_SECONDS,
      FALLBACK_MAX_TAIL_TOTAL_SECONDS,
    );
  if (!chosen) throw new Error('No safe trailing quiet gap found.');

  return {
    cutSample: Math.round(
      ((chosen.run.start + chosen.run.end + 1) / 2) * WINDOW_SAMPLES,
    ),
  };
}

function encodeMp3(samples) {
  const encoder = new lame.Mp3Encoder(1, SAMPLE_RATE, BITRATE_KBPS);
  const chunks = [];
  for (let index = 0; index < samples.length; index += 1152) {
    const encoded = encoder.encodeBuffer(samples.subarray(index, index + 1152));
    if (encoded.length > 0) chunks.push(Buffer.from(encoded));
  }
  const tail = encoder.flush();
  if (tail.length > 0) chunks.push(Buffer.from(tail));
  return Buffer.concat(chunks);
}

/**
 * Clean a raw IBM MP3 response:
 * - decode to PCM with the system afconvert tool
 * - trim the MP3 encoder delay
 * - apply the 10 ms onset fade
 * - cut inside the quiet gap before the trailing noise burst
 * - encode a 128 kbps MP3 with no ID3 tag
 */
export function cleanIbmMp3Buffer(rawMp3) {
  const id = `${process.pid}-${(temporaryFileCounter += 1)}`;
  const rawPath = join(temporaryDirectory, `raw-${id}.mp3`);
  const wavPath = join(temporaryDirectory, `decoded-${id}.wav`);

  try {
    writeFileSync(rawPath, rawMp3);
    try {
      execFileSync(
        'afconvert',
        ['-f', 'WAVE', '-d', 'LEI16', rawPath, wavPath],
        { stdio: ['ignore', 'ignore', 'pipe'] },
      );
    } catch (error) {
      const stderr =
        error && typeof error.stderr === 'object'
          ? error.stderr.toString().trim()
          : '';
      throw new Error(
        `Could not decode raw IBM MP3 with afconvert: ${
          stderr || (error instanceof Error ? error.message : String(error))
        }`,
      );
    }

    const decoded = parsePcmWav(readFileSync(wavPath));
    const { cutSample } = analyze(decoded);
    if (cutSample <= PRE_ROLL_SAMPLES + FADE_IN_SAMPLES) {
      throw new Error(`IBM cleanup cutoff is too early: ${cutSample}`);
    }

    const segment = new Int16Array(cutSample - PRE_ROLL_SAMPLES);
    for (let index = 0; index < segment.length; index += 1) {
      segment[index] = decoded[PRE_ROLL_SAMPLES + index];
    }
    for (let index = 0; index < FADE_IN_SAMPLES; index += 1) {
      segment[index] = Math.round(
        segment[index] *
          (0.5 * (1 - Math.cos((Math.PI * index) / FADE_IN_SAMPLES))),
      );
    }
    return encodeMp3(segment);
  } finally {
    rmSync(rawPath, { force: true });
    rmSync(wavPath, { force: true });
  }
}
