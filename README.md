# Tucano

Tucano is a desktop app for learning Brazilian Portuguese. It includes
spaced-repetition practice, word details with IPA, usage annotations, and
pre-generated IBM audio.

Built with Electron, React, TypeScript, and Tailwind CSS.

## Requirements

- Node.js >= 21.2.0 and npm >= 7
- macOS for audio generation and macOS DMG packaging (`afconvert`)

## Install and run

```bash
npm install
```

The licensed 20k dictionary is not committed to this repository. Download
`cbras-20k-wordlist-2026-12.json` from the private
[portugueseDictionaryCreator release](https://github.com/TorstenStueber/portugueseDictionaryCreator/releases/tag/wordlist-2026-12)
(access required) and place it at:

```text
src/main/wordlist/wordList.local.json
```

The file is gitignored and is bundled into the app at build time.

Start the app:

```bash
npm start
```

On first run, open **Settings** and choose the repository's `data` directory.
The app uses it for `usage.json` and `audio/`.

## Build

```bash
npm run build
npm run package
```

`npm run build` creates the production main and renderer bundles.
`npm run package` creates macOS installers in `release/build` for x64 and
arm64.

## Tests

```bash
npm test
npm run lint
npx tsc --noEmit
```

## Data and audio

- `data/usage.json` stores manual usage annotations, keyed by word ID. The app
  reads it at startup and saves edits made in the word details view.
- `data/audio` stores pre-generated IBM Watson Text to Speech clips. The current
  word list needs 157,596 clips (~2.67 GiB). The app reads these files and never
  calls IBM at runtime; a missing clip is reported as an error.
- Audio files are content-addressed: each filename is a hash of the TTS input,
  provider, model, voice and language, under the first two hex characters (for
  example `data/audio/ab/ab…mp3`). Identical TTS inputs share one clip.
- The active `data/audio` cache and `usage.json` are intended to be tracked.
  Backup audio, local environment files, and credentials are gitignored.

## Tools

### IBM audio generator

The app only plays pre-generated audio. New or corrected word-list entries are
handled by the standalone script `scripts/generateAudioIbm.mjs`:

```bash
node scripts/generateAudioIbm.mjs --delete-models
```

It reads the target IPAs from `src/main/wordlist/wordList.local.json`, creates
missing clips, and cleans each new clip (10 ms start fade and removal of the
trailing noise tail). It writes 128 kbps MP3s to the configured data directory.
The app never invokes it.

Credentials are read from `~/.config/tucano/ibm-tts-standard.json` (keys
`apiKey` and `url`) or from the file named by `IBM_TTS_CREDENTIALS`. The data
directory comes from the app settings, or from `TUCANO_DATA_DIRECTORY`. Audio
generation requires macOS because it uses `afconvert`.

Useful commands:

```bash
# Show what would be generated without calling IBM.
node scripts/generateAudioIbm.mjs --dry-run

# Generate only missing, empty, or raw IBM clips.
node scripts/generateAudioIbm.mjs --delete-models

# Force regeneration of all targets for one word.
node scripts/generateAudioIbm.mjs --delete-models --force --word-id=689
```

Options:

| Option | Effect |
| --- | --- |
| `--dry-run` | Report the pending targets without synthesizing anything |
| `--delete-models` | Delete the temporary IBM pronunciation models after the run |
| `--force` | Regenerate existing clips too |
| `--word-id=<id>` | Restrict to targets belonging to one word (ID is in **Technical details**) |
| `--limit=<n>` | Limit how many pending targets are processed |

`scripts/ibmAudioCleanup.mjs` is the cleanup module used by the generator. It
has no standalone command.

The dictionary itself is maintained in the separate
[portugueseDictionaryCreator](https://github.com/TorstenStueber/portugueseDictionaryCreator)
repository.

## License

MIT. See [LICENSE](LICENSE).
