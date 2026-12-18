import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';

import {
  InflectionType,
  InflectionTypeDeclination,
  InflectionTypeImperative,
  InflectionTypeTime,
  ReverseIndexItem,
} from '../../shared/dictionary';
import { Lemma, WordVariant } from '../../shared/dictionary/lemma';
import { Conjugation } from '../../shared/dictionary/wordStructure';
import { useUsageContext } from '../contexts/usage';
import { describeInflectionType } from '../helpers/inflections';
import { describeWordType } from '../helpers/words';
import AudioButton from './AudioButton';

interface WordDetailsProps {
  item: ReverseIndexItem;
  onClose: () => void;
}

const PERSON_COLUMNS = [
  { key: 'eu', label: 'eu' },
  { key: 'ele', label: 'ele/ela' },
  { key: 'nós', label: 'nós' },
  { key: 'eles', label: 'eles/elas' },
] as const;

type PersonKey = (typeof PERSON_COLUMNS)[number]['key'];
type PersonalForms = Partial<Record<PersonKey, WordVariant>>;

function isDeclensionCellHighlighted(
  highlightType: InflectionType | undefined,
  key: InflectionTypeDeclination,
): boolean {
  if (highlightType === undefined) return false;
  if (highlightType === key) return true;
  return (
    typeof highlightType === 'object' &&
    highlightType.type === 'participio' &&
    highlightType.subType === key
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-6">
      <h3 className="mb-2 text-lg font-bold">{title}</h3>
      {children}
    </section>
  );
}

function UsageEditor({ wordId }: { wordId: number }) {
  const { usages, error, isLoading, dataDirectory, saveUsage } =
    useUsageContext();
  const savedUsage = usages[wordId] ?? '';

  const [value, setValue] = useState(savedUsage);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | undefined>();
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    setValue(savedUsage);
    setSaveError(undefined);
  }, [savedUsage, wordId]);

  useEffect(() => {
    setIsSaved(false);
  }, [wordId]);

  const hasDataDirectory = dataDirectory !== undefined;
  const canSave =
    hasDataDirectory &&
    error === undefined &&
    !isLoading &&
    !isSaving &&
    value.trim() !== savedUsage;

  const handleSave = async () => {
    setSaveError(undefined);
    setIsSaved(false);
    setIsSaving(true);

    try {
      await saveUsage(wordId, value);
      setIsSaved(true);
    } catch (saveFailure) {
      setSaveError(
        saveFailure instanceof Error
          ? saveFailure.message
          : String(saveFailure),
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Section title="Usage">
      <textarea
        className="min-h-20 w-full rounded-md border border-slate-400 bg-white px-3 py-2 text-sm shadow-inner focus:border-slate-600 focus:outline-none focus:ring-2 focus:ring-slate-500/40 disabled:opacity-60"
        rows={3}
        spellCheck="false"
        placeholder="Optional usage note"
        value={value}
        disabled={!hasDataDirectory || isLoading || error !== undefined}
        onChange={(event) => {
          setValue(event.target.value);
          setIsSaved(false);
          setSaveError(undefined);
        }}
      />
      {!hasDataDirectory && (
        <p className="mt-2 text-sm text-slate-600">
          Set a data directory in Settings to edit usage notes.
        </p>
      )}
      {error !== undefined && (
        <p className="mt-2 text-sm text-red-800">{error}</p>
      )}
      {saveError !== undefined && (
        <p className="mt-2 text-sm text-red-800">{saveError}</p>
      )}
      <div className="mt-2 flex items-center gap-3">
        <button
          type="button"
          className="rounded-md bg-slate-700 px-3 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-slate-600 disabled:opacity-60"
          disabled={!canSave}
          onClick={() => {
            handleSave().catch(console.error);
          }}
        >
          {isSaving ? 'Saving…' : 'Save usage'}
        </button>
        {isSaved && <span className="text-sm text-slate-700">Saved.</span>}
      </div>
    </Section>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[10rem_1fr] gap-3 py-0.5">
      <span className="text-slate-600">{label}</span>
      <span>{value}</span>
    </div>
  );
}

function WordVariants({
  wordId,
  slot,
  value,
  audioLabel,
  textClassName,
}: {
  wordId: number;
  slot: string;
  value: WordVariant | undefined;
  audioLabel: string;
  textClassName: string;
}) {
  const variants =
    value === undefined ? [] : Array.isArray(value) ? value : [value];

  if (variants.length === 0) {
    return <span className="text-slate-400">—</span>;
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-x-1 gap-y-1">
      {variants.map((variant, index) => (
        <span key={variant} className="inline-flex items-center gap-1">
          {index > 0 && <span className="text-slate-400">/</span>}
          {variant.length > 0 ? (
            <>
              <span className={textClassName}>{variant}</span>
              <AudioButton
                wordId={wordId}
                slot={slot}
                variant={index}
                ariaLabel={
                  variants.length > 1
                    ? `${audioLabel}, variant ${index + 1}`
                    : audioLabel
                }
                large={false}
              />
            </>
          ) : (
            <span className="text-slate-400">—</span>
          )}
        </span>
      ))}
    </span>
  );
}

function formatWordVariant(value: WordVariant | undefined): string | undefined {
  if (value === undefined) return undefined;

  const text = Array.isArray(value) ? value.join(' / ') : value;
  return text.length > 0 ? text : undefined;
}

function FormRow({
  wordId,
  label,
  slot,
  value,
  isHighlighted,
}: {
  wordId: number;
  label: string;
  slot: string;
  value: WordVariant | undefined;
  isHighlighted: boolean;
}) {
  const text = formatWordVariant(value);
  if (text === undefined) return null;

  return (
    <div
      className={`grid grid-cols-[10rem_1fr] gap-3 py-0.5 ${
        isHighlighted ? '-mx-2 rounded-md bg-amber-100 px-2' : ''
      }`}
    >
      <span className="text-slate-600">{label}</span>
      <span>
        <WordVariants
          wordId={wordId}
          slot={slot}
          value={value}
          audioLabel={`Play ${label.toLowerCase()}`}
          textClassName={isHighlighted ? 'font-semibold text-slate-900' : ''}
        />
      </span>
    </div>
  );
}

function DeclensionCell({
  wordId,
  slot,
  value,
  isHighlighted,
  audioLabel,
}: {
  wordId: number;
  slot: string;
  value: WordVariant | undefined;
  isHighlighted: boolean;
  audioLabel: string;
}) {
  return (
    <td
      className={`py-1 pr-3 ${
        isHighlighted
          ? 'rounded-md bg-amber-100 font-semibold text-slate-900'
          : ''
      }`}
    >
      <WordVariants
        wordId={wordId}
        slot={slot}
        value={value}
        audioLabel={audioLabel}
        textClassName={isHighlighted ? 'font-semibold text-slate-900' : ''}
      />
    </td>
  );
}

function DeclensionMatrix({
  wordId,
  label,
  maleSingular,
  femaleSingular,
  malePlural,
  femalePlural,
  highlightType,
  slotRoot,
}: {
  wordId: number;
  label: string;
  maleSingular: WordVariant | undefined;
  femaleSingular: WordVariant | undefined;
  malePlural: WordVariant | undefined;
  femalePlural: WordVariant | undefined;
  highlightType: InflectionType | undefined;
  slotRoot: string | undefined;
}) {
  const hasMale = maleSingular !== undefined || malePlural !== undefined;
  const hasFemale = femaleSingular !== undefined || femalePlural !== undefined;
  const hasSingular =
    maleSingular !== undefined || femaleSingular !== undefined;
  const hasPlural = malePlural !== undefined || femalePlural !== undefined;

  if (!hasSingular && !hasPlural) return null;

  return (
    <div className="overflow-x-auto">
      <table
        aria-label={label}
        className="w-full table-fixed border-collapse text-left"
      >
        <thead>
          <tr className="border-b border-slate-300">
            <th scope="col" className="w-28 py-1 pr-3" aria-label="Form" />
            {hasMale && (
              <th scope="col" className="py-1 pr-3 font-semibold">
                Male
              </th>
            )}
            {hasFemale && (
              <th scope="col" className="py-1 pr-3 font-semibold">
                Female
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {hasSingular && (
            <tr>
              <th
                scope="row"
                className="w-28 py-1 pr-3 text-left font-normal text-slate-600"
              >
                Singular
              </th>
              {hasMale && (
                <DeclensionCell
                  wordId={wordId}
                  slot={
                    slotRoot === undefined
                      ? 'maleSingular'
                      : `${slotRoot}.maleSingular`
                  }
                  value={maleSingular}
                  isHighlighted={isDeclensionCellHighlighted(
                    highlightType,
                    'maleSingular',
                  )}
                  audioLabel="Play male singular form"
                />
              )}
              {hasFemale && (
                <DeclensionCell
                  wordId={wordId}
                  slot={
                    slotRoot === undefined
                      ? 'femaleSingular'
                      : `${slotRoot}.femaleSingular`
                  }
                  value={femaleSingular}
                  isHighlighted={isDeclensionCellHighlighted(
                    highlightType,
                    'femaleSingular',
                  )}
                  audioLabel="Play female singular form"
                />
              )}
            </tr>
          )}
          {hasPlural && (
            <tr>
              <th
                scope="row"
                className="w-28 py-1 pr-3 text-left font-normal text-slate-600"
              >
                Plural
              </th>
              {hasMale && (
                <DeclensionCell
                  wordId={wordId}
                  slot={
                    slotRoot === undefined
                      ? 'malePlural'
                      : `${slotRoot}.malePlural`
                  }
                  value={malePlural}
                  isHighlighted={isDeclensionCellHighlighted(
                    highlightType,
                    'malePlural',
                  )}
                  audioLabel="Play male plural form"
                />
              )}
              {hasFemale && (
                <DeclensionCell
                  wordId={wordId}
                  slot={
                    slotRoot === undefined
                      ? 'femalePlural'
                      : `${slotRoot}.femalePlural`
                  }
                  value={femalePlural}
                  isHighlighted={isDeclensionCellHighlighted(
                    highlightType,
                    'femalePlural',
                  )}
                  audioLabel="Play female plural form"
                />
              )}
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

function ConjugationCell({
  wordId,
  slot,
  value,
  isHighlighted,
  audioLabel,
}: {
  wordId: number;
  slot: string;
  value: WordVariant | undefined;
  isHighlighted: boolean;
  audioLabel: string;
}) {
  return (
    <td
      className={`break-words px-2 py-1.5 text-center align-top ${
        isHighlighted
          ? 'bg-amber-100 font-semibold text-slate-900'
          : 'text-slate-800'
      }`}
    >
      <WordVariants
        wordId={wordId}
        slot={slot}
        value={value}
        audioLabel={audioLabel}
        textClassName={isHighlighted ? 'font-semibold text-slate-900' : ''}
      />
    </td>
  );
}

type ConjugationRowData = {
  label: string;
  tenseType: InflectionTypeTime | InflectionTypeImperative;
  forms: PersonalForms | undefined;
};

function ConjugationRow({
  wordId,
  label,
  forms,
  tenseType,
  highlightType,
}: {
  wordId: number;
  label: string;
  forms: PersonalForms | undefined;
  tenseType: InflectionTypeTime | InflectionTypeImperative;
  highlightType: InflectionType | undefined;
}) {
  const isHighlighted = (person: PersonKey) => {
    if (highlightType === undefined || typeof highlightType !== 'object') {
      return false;
    }
    return highlightType.type === tenseType && highlightType.subType === person;
  };

  return (
    <tr className="odd:bg-white even:bg-slate-50">
      <th
        scope="row"
        className="w-32 px-2 py-1.5 text-left font-normal text-slate-600"
      >
        {label}
      </th>
      {PERSON_COLUMNS.map(({ key, label: personLabel }) => (
        <ConjugationCell
          key={key}
          wordId={wordId}
          slot={`conjugation.${tenseType}.${key}`}
          value={forms?.[key]}
          isHighlighted={isHighlighted(key)}
          audioLabel={`Play ${label.toLowerCase()} ${personLabel.toLowerCase()} form`}
        />
      ))}
    </tr>
  );
}

function ConjugationTable({
  wordId,
  ariaLabel,
  rows,
  highlightType,
}: {
  wordId: number;
  ariaLabel: string;
  rows: ConjugationRowData[];
  highlightType: InflectionType | undefined;
}) {
  return (
    <div>
      <table
        aria-label={ariaLabel}
        className="w-full table-fixed border-collapse text-sm"
      >
        <colgroup>
          <col className="w-32" />
          <col />
          <col />
          <col />
          <col />
        </colgroup>
        <thead>
          <tr>
            <th
              scope="col"
              className="sticky top-0 z-10 w-32 border-b border-slate-300 bg-slate-200 px-2 py-1.5 text-left font-semibold"
            >
              Form
            </th>
            {PERSON_COLUMNS.map(({ key, label }) => (
              <th
                key={key}
                scope="col"
                className="sticky top-0 z-10 border-b border-slate-300 bg-slate-200 px-2 py-1.5 text-center font-semibold"
              >
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ label, forms, tenseType }) => (
            <ConjugationRow
              key={tenseType}
              wordId={wordId}
              label={label}
              forms={forms}
              tenseType={tenseType}
              highlightType={highlightType}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function VerbSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="mb-4 rounded-md border border-slate-300 bg-white/70">
      <h3 className="px-3 py-2 text-base font-bold text-slate-800">{title}</h3>
      <div className="border-t border-slate-300 p-3">{children}</div>
    </section>
  );
}

function VerbForms({
  wordId,
  conjugation,
  highlightType,
}: {
  wordId: number;
  conjugation: Conjugation<WordVariant>;
  highlightType: InflectionType | undefined;
}) {
  const indicativeRows: ConjugationRowData[] = [
    {
      label: 'Present',
      tenseType: 'indicativoPresente',
      forms: conjugation.indicativoPresente,
    },
    {
      label: 'Past imperfect',
      tenseType: 'indicativoPreteritoImperfeito',
      forms: conjugation.indicativoPreteritoImperfeito,
    },
    {
      label: 'Past perfect',
      tenseType: 'indicativoPreteritoPerfeito',
      forms: conjugation.indicativoPreteritoPerfeito,
    },
    {
      label: 'Past pluperfect',
      tenseType: 'indicativoPreteritoMaisQuePerfeito',
      forms: conjugation.indicativoPreteritoMaisQuePerfeito,
    },
    {
      label: 'Future',
      tenseType: 'futuroDePresente',
      forms: conjugation.futuroDePresente,
    },
    {
      label: 'Conditional',
      tenseType: 'futuroDePreterito',
      forms: conjugation.futuroDePreterito,
    },
  ];

  const subjunctiveRows: ConjugationRowData[] = [
    {
      label: 'Present',
      tenseType: 'subjunctivoPresente',
      forms: conjugation.subjunctivoPresente,
    },
    {
      label: 'Past imperfect',
      tenseType: 'subjunctivoPreteritoImperfeito',
      forms: conjugation.subjunctivoPreteritoImperfeito,
    },
    {
      label: 'Future',
      tenseType: 'subjunctivoFuturo',
      forms: conjugation.subjunctivoFuturo,
    },
  ];

  const imperativeRows: ConjugationRowData[] = [
    {
      label: 'Affirmative',
      tenseType: 'imperativoAfirmativo',
      forms: conjugation.imperativoAfirmativo,
    },
    {
      label: 'Negative',
      tenseType: 'imperativoNegativo',
      forms: conjugation.imperativoNegativo,
    },
  ];

  const personalInfinitiveRows: ConjugationRowData[] = [
    {
      label: 'Personal infinitive',
      tenseType: 'infinitivoPessoal',
      forms: conjugation.infinitivoPessoal,
    },
  ];

  return (
    <>
      <div className="mb-4">
        <InfoRow label="Conjugation form" value={conjugation.conjugationForm} />
      </div>
      <VerbSection title="Non-finite forms">
        <FormRow
          wordId={wordId}
          label="Infinitive"
          slot="conjugation.infinitivo"
          value={conjugation.infinitivo}
          isHighlighted={highlightType === 'infinitivo'}
        />
        <FormRow
          wordId={wordId}
          label="Gerund"
          slot="conjugation.gerundio"
          value={conjugation.gerundio}
          isHighlighted={highlightType === 'gerundio'}
        />
        <h4 className="mb-1 mt-4 font-semibold">Participle</h4>
        <DeclensionMatrix
          wordId={wordId}
          label="Participle forms"
          maleSingular={conjugation.participio?.maleSingular}
          femaleSingular={conjugation.participio?.femaleSingular}
          malePlural={conjugation.participio?.malePlural}
          femalePlural={conjugation.participio?.femalePlural}
          highlightType={highlightType}
          slotRoot="conjugation.participio"
        />
      </VerbSection>
      <VerbSection title="Indicative">
        <ConjugationTable
          wordId={wordId}
          ariaLabel="Indicative conjugation"
          rows={indicativeRows}
          highlightType={highlightType}
        />
      </VerbSection>
      <VerbSection title="Subjunctive">
        <ConjugationTable
          wordId={wordId}
          ariaLabel="Subjunctive conjugation"
          rows={subjunctiveRows}
          highlightType={highlightType}
        />
      </VerbSection>
      <VerbSection title="Imperative">
        <ConjugationTable
          wordId={wordId}
          ariaLabel="Imperative conjugation"
          rows={imperativeRows}
          highlightType={highlightType}
        />
      </VerbSection>
      <VerbSection title="Personal infinitive">
        <ConjugationTable
          wordId={wordId}
          ariaLabel="Personal infinitive conjugation"
          rows={personalInfinitiveRows}
          highlightType={highlightType}
        />
      </VerbSection>
    </>
  );
}

function DeclensionForms({
  wordId,
  maleSingular,
  femaleSingular,
  malePlural,
  femalePlural,
  highlightType,
}: {
  wordId: number;
  maleSingular: WordVariant;
  femaleSingular: WordVariant;
  malePlural: WordVariant;
  femalePlural: WordVariant;
  highlightType: InflectionType | undefined;
}) {
  return (
    <Section title="Declension">
      <DeclensionMatrix
        wordId={wordId}
        label="Declension forms"
        maleSingular={maleSingular}
        femaleSingular={femaleSingular}
        malePlural={malePlural}
        femalePlural={femalePlural}
        highlightType={highlightType}
        slotRoot={undefined}
      />
    </Section>
  );
}

function LemmaForms({
  lemma,
  highlightType,
}: {
  lemma: Lemma;
  highlightType: InflectionType | undefined;
}) {
  switch (lemma.type) {
    case 'noun':
      return (
        <Section title="Declension">
          <DeclensionMatrix
            wordId={lemma.wordId}
            label="Noun declension"
            maleSingular={lemma.declination.maleSingular}
            femaleSingular={lemma.declination.femaleSingular}
            malePlural={lemma.declination.malePlural}
            femalePlural={lemma.declination.femalePlural}
            highlightType={highlightType}
            slotRoot="declination"
          />
        </Section>
      );

    case 'verb':
      return (
        <VerbForms
          wordId={lemma.wordId}
          conjugation={lemma.conjugation}
          highlightType={highlightType}
        />
      );

    case 'preposition':
    case 'conjunction':
    case 'adverb':
    case 'interjection':
    case 'numeral':
    case 'simplePronoun':
    case 'invariantDeterminer':
      return (
        <Section title="Form">
          <FormRow
            wordId={lemma.wordId}
            label="Form"
            slot="standard"
            value={lemma.standard}
            isHighlighted={highlightType === 'simple'}
          />
        </Section>
      );

    case 'adjective':
    case 'determiner':
    case 'fullPronoun':
      return (
        <DeclensionForms
          wordId={lemma.wordId}
          maleSingular={lemma.maleSingular}
          femaleSingular={lemma.femaleSingular}
          malePlural={lemma.malePlural}
          femalePlural={lemma.femalePlural}
          highlightType={highlightType}
        />
      );

    case 'pluralPronoun':
      return (
        <Section title="Declension">
          <DeclensionMatrix
            wordId={lemma.wordId}
            label="Pronoun declension"
            maleSingular={undefined}
            femaleSingular={undefined}
            malePlural={lemma.malePlural}
            femalePlural={lemma.femalePlural}
            highlightType={highlightType}
            slotRoot={undefined}
          />
        </Section>
      );

    case 'pluralDeterminer':
      return (
        <Section title="Declension">
          <DeclensionMatrix
            wordId={lemma.wordId}
            label="Determiner declension"
            maleSingular={undefined}
            femaleSingular={undefined}
            malePlural={lemma.malePlural}
            femalePlural={lemma.femalePlural}
            highlightType={highlightType}
            slotRoot={undefined}
          />
        </Section>
      );
  }

  throw new Error('Unreachable');
}

function TranslationList({
  label,
  translations,
}: {
  label: string;
  translations: string[];
}) {
  return (
    <div>
      <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </h4>
      {translations.length > 0 ? (
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {translations.map((translation) => (
            <span
              key={translation}
              className="rounded-full bg-slate-200 px-2.5 py-0.5 text-sm text-slate-800"
            >
              {translation}
            </span>
          ))}
        </div>
      ) : (
        <div className="mt-1 text-slate-500">—</div>
      )}
    </div>
  );
}

export default function WordDetails({ item, onClose }: WordDetailsProps) {
  const { lemma } = item;
  const inflectionDescription = describeInflectionType(item.inflectionType);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="word-details-title"
        className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-md bg-slate-100 shadow-2xl"
      >
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-300 p-6 pb-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="word-details-title" className="text-3xl font-bold">
                {lemma.word}
              </h2>
              <AudioButton
                wordId={lemma.wordId}
                slot="head"
                variant={0}
                ariaLabel={`Play headword ${lemma.word}`}
                large
              />
              <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-sm font-medium text-slate-600">
                {describeWordType(lemma)}
              </span>
            </div>
            {inflectionDescription !== undefined && (
              <div className="mt-2 text-sm text-slate-600">
                Showing{' '}
                <span className="font-semibold text-slate-800">
                  {item.word}
                </span>{' '}
                — {inflectionDescription}
              </div>
            )}
          </div>
          <button
            type="button"
            aria-label="Close word details"
            className="shrink-0 rounded-md bg-slate-400 px-3 py-1 text-2xl leading-none hover:bg-slate-300"
            onClick={onClose}
            autoFocus
          >
            ×
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-6">
          <div className="grid gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
            <div className="space-y-5">
              <Section title="Translations">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
                  <TranslationList
                    label="English"
                    translations={lemma.english}
                  />
                  <TranslationList
                    label="German"
                    translations={lemma.german ?? []}
                  />
                </div>
              </Section>
              <UsageEditor wordId={lemma.wordId} />
            </div>

            <div className="min-w-0">
              <LemmaForms lemma={lemma} highlightType={item.inflectionType} />
            </div>
          </div>

          <details className="mt-6 border-t border-slate-300 pt-3">
            <summary className="cursor-pointer text-xs font-medium text-slate-500 hover:text-slate-700">
              Technical details
            </summary>
            <div className="mt-1 text-xs text-slate-500">
              Word ID: {lemma.wordId}
            </div>
          </details>
        </div>
      </div>
    </div>
  );
}
