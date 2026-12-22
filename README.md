# Tucano

Tucano is a desktop app for learning Brazilian Portuguese. It includes
spaced-repetition practice, a searchable dictionary, word details with IPA,
usage annotations, and pre-generated IBM audio.

Built with Electron, React, TypeScript, and Tailwind CSS.

## Requirements

- Node.js >= 21.2.0 and npm >= 7
- macOS for audio generation and macOS DMG packaging (`afconvert`)

## Install and run

```bash
npm install
```

The current dictionary artifacts are tracked in this repository under:

```text
src/main/wordlist/dictionary/wordList.json
src/main/wordlist/dictionary/wordMetadata.json
src/main/wordlist/dictionary/exampleSentences.json
```

They are the assets attached to the
[`tucano-wordlist-2026-12`](https://github.com/TorstenStueber/portugueseDictionaryCreator/releases/tag/tucano-wordlist-2026-12)
release of the dictionary creator project. No setup copy is required.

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
npm run validate:wordlist
```

`validate:wordlist` checks the dictionary, sparse metadata, complete
example-sentence dataset, and usage annotations.

## Dictionary

The **Dictionary** view has three tabs: **Word search**, **All words**, and
**Recent words**. All words shows the full dictionary in its supplied learning
order at 100 lemmas per page. Recent words shows the last 50 words encountered
in learning sessions, most recent first; the history is stored locally by the
app.

Search covers inflected forms, accepted spelling variants, search-only
variants, and contextual variants. Word Details shows translations,
pronunciations, forms, examples, usage notes, alternatives, and links to other
meanings of the same spelling. Fixed phrases are learned as one unit; verbal
phrases derive their forms from the referenced verb.

Dictionary metadata is sparse: entries without supplemental information are
omitted and supplied entries are looked up by `wordId`. The complete example
dataset contains two sentences per word; each sentence has one `...`
placeholder plus the exact surface-form answer. Word Details displays the
reconstructed sentence with the answer emphasized; training shows the original
sentence with the ellipsis.

Stored learning progress is keyed by word ID and is not automatically remapped
when the dictionary changes. The current release preserves the existing IDs for
the learned prefix (1–156).

The main **Progress** card shows an approximate CEFR vocabulary band based on
cumulative learned words. The band boundaries are A1 at 750, A2 at 1,500, B1 at
2,500, B2 at 5,000, and C1 at 9,000; C2 covers the remaining dictionary
entries. At an exact boundary, the completed lower band is shown at 100%; the
next word starts the next band. These are vocabulary-size estimates, not CEFR
certification.

## Data and audio

- `data/usage.json` stores manual usage annotations, keyed by current dictionary
  word ID. The app reads it at startup and saves edits made in the word details
  view.
- `data/english.json` and `data/german.json` store per-language translation
  overrides, keyed by word ID. An entry replaces the word-list translations for
  that language; removing it restores the word-list translations. The app reads
  them at startup and whenever the data directory changes.
- `data/audio` stores pre-generated IBM Watson Text to Speech clips. The current
  word list needs 152,663 clips (~2.59 GiB). The app reads these files and never
  calls IBM at runtime; a missing clip is reported as an error.
- Audio files are content-addressed: each filename is a hash of the TTS input,
  provider, model, voice and language, under the first two hex characters (for
  example `data/audio/ab/ab…mp3`). Identical TTS inputs share one clip.
- The active `data/audio` cache, `usage.json`, and the two translation override
  files are intended to be tracked. Backup audio, local environment files, and
  credentials are gitignored.
- `src/main/wordlist/dictionary/exampleSentences.json` stores the complete
  example-sentence dataset, keyed by word ID.

## Tools

### IBM audio generator

The app only plays pre-generated audio. New or corrected word-list entries are
handled by the standalone script `scripts/generateAudioIbm.mjs`:

```bash
node scripts/generateAudioIbm.mjs --delete-models
```

It reads the target headword/form/variant IPAs and derived verbal-phrase forms
from `src/main/wordlist/dictionary/wordList.json`, creates missing clips, and
cleans each new clip (10 ms start fade and removal of the trailing noise tail).
It writes 128 kbps MP3s to the configured data directory. The app never invokes
it.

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

# Remove clips that the current dictionary no longer references.
node scripts/generateAudioIbm.mjs --prune

# Force regeneration of all targets for one word.
node scripts/generateAudioIbm.mjs --delete-models --force --word-id=689
```

Options:

| Option | Effect |
| --- | --- |
| `--dry-run` | Report the pending targets without synthesizing anything |
| `--delete-models` | Delete the temporary IBM pronunciation models after the run |
| `--force` | Regenerate existing clips too |
| `--word-id=<id>` | Restrict to targets belonging to one word (ID is shown in the Word Details header) |
| `--limit=<n>` | Limit how many pending targets are processed |
| `--prune` | Remove MP3 files not referenced by the current dictionary; cannot be combined with `--limit` or `--word-id` |

`scripts/ibmAudioCleanup.mjs` is the cleanup module used by the generator. It
has no standalone command.

The dictionary itself is maintained in the separate
[portugueseDictionaryCreator](https://github.com/TorstenStueber/portugueseDictionaryCreator)
repository.

## License

MIT. See [LICENSE](LICENSE).
