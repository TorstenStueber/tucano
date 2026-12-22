import { createContext, useContext, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';

import {
  InflectionType,
  InflectionTypeDeclination,
  InflectionTypeImperative,
  InflectionTypeTime,
} from '../../shared/dictionary';
import { Lemma, WordVariant } from '../../shared/dictionary/lemma';
import { Conjugation } from '../../shared/dictionary/wordStructure';
import { resolveAudioIpa } from '../../shared/audio';
import {
  parseTranslationText,
  TranslationLanguage,
} from '../../shared/translations';
import { useTranslationsContext } from '../contexts/translations';
import { useUsageContext } from '../contexts/usage';
import { describeInflectionType } from '../helpers/inflections';
import makeIpcCall from '../helpers/ipcCall';
import { describeWordType } from '../helpers/words';
import AudioButton from './AudioButton';
import ExampleSentenceText from './ExampleSentenceText';

export interface WordDetailsItem {
  lemma: Lemma;
  word?: string;
  inflectionType?: InflectionType;
}

export interface WordDetailsNavigation {
  hasPrevious: boolean;
  hasNext: boolean;
  onPrevious: () => void;
  onNext: () => void;
}

interface WordDetailsProps {
  item: WordDetailsItem;
  navigation: WordDetailsNavigation | undefined;
  onOpenWord: ((wordId: number) => void) | undefined;
  onClose: () => void;
}

const PERSON_COLUMNS = [
  { key: 'eu', label: 'eu' },
  { key: 'ele', label: 'ele/ela' },
  { key: 'nós', label: 'nós' },
  { key: 'eles', label: 'eles/elas' },
] as const;

type PersonKey = (typeof PERSON_COLUMNS)[number]['key'];

const WordLemmaContext = createContext<Lemma | undefined>(undefined);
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
      <h3 className="mb-2 text-sm font-semibold text-slate-800">{title}</h3>
      {children}
    </section>
  );
}

function PencilIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className="h-4 w-4"
    >
      <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a.996.996 0 0 0 0-1.41l-2.34-2.34a1.003 1.003 0 0 0-1.42 0l-1.83 1.83 3.75 3.75 1.84-1.83z" />
    </svg>
  );
}

function PencilButton({
  label,
  disabled,
  onClick,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded text-slate-700 transition-colors hover:bg-slate-200 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40"
      disabled={disabled}
      onClick={onClick}
    >
      <PencilIcon />
    </button>
  );
}

function UsageEditor({ wordId }: { wordId: number }) {
  const { usages, error, isLoading, dataDirectory, saveUsage } =
    useUsageContext();
  const savedUsage = usages[wordId] ?? '';

  const [value, setValue] = useState(savedUsage);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | undefined>();

  useEffect(() => {
    setValue(savedUsage);
    setSaveError(undefined);
  }, [savedUsage, wordId]);

  useEffect(() => {
    setIsEditing(false);
    setSaveError(undefined);
  }, [wordId]);

  const hasDataDirectory = dataDirectory !== undefined;
  const canEdit = hasDataDirectory && error === undefined && !isLoading;
  const canSave = canEdit && !isSaving && value.trim() !== savedUsage;

  const handleEdit = () => {
    setValue(savedUsage);
    setSaveError(undefined);
    setIsEditing(true);
  };

  const handleCancel = () => {
    setValue(savedUsage);
    setSaveError(undefined);
    setIsEditing(false);
  };

  const handleSave = async () => {
    setSaveError(undefined);
    setIsSaving(true);

    try {
      await saveUsage(wordId, value);
      setIsEditing(false);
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

  const editButton = (
    <PencilButton
      label="Edit usage note"
      disabled={!canEdit}
      onClick={handleEdit}
    />
  );

  return (
    <section className="mb-6">
      <div className="mb-2 flex items-center gap-2">
        <h3 className="text-sm font-semibold text-slate-800">Usage</h3>
        {!isEditing && editButton}
      </div>
      {isEditing ? (
        <>
          <textarea
            aria-label="Usage note"
            className="min-h-20 w-full rounded-md border border-slate-400 bg-white px-3 py-2 text-sm shadow-inner placeholder:text-slate-600 focus:border-slate-600 focus:outline-none focus:ring-2 focus:ring-slate-500/40 disabled:opacity-60"
            rows={3}
            autoFocus
            spellCheck="false"
            placeholder="Optional usage note"
            value={value}
            disabled={!canEdit || isSaving}
            onChange={(event) => {
              setValue(event.target.value);
              setSaveError(undefined);
            }}
          />
          <div className="mt-2 flex items-center gap-2">
            <button
              type="button"
              className="rounded-md bg-slate-700 px-3 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-slate-600 disabled:opacity-60"
              disabled={!canSave}
              onClick={() => {
                handleSave().catch(console.error);
              }}
            >
              {isSaving ? 'Saving…' : 'Confirm'}
            </button>
            <button
              type="button"
              className="rounded-md border border-slate-400 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60"
              disabled={isSaving}
              onClick={handleCancel}
            >
              Cancel
            </button>
          </div>
        </>
      ) : (
        <div className="break-words whitespace-pre-wrap text-sm text-slate-700">
          {savedUsage.trim().length > 0 ? savedUsage : '-'}
        </div>
      )}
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
    </section>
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

function MetadataVariant({ lemma, form }: { lemma: Lemma; form: string }) {
  const ipa = lemma.variantPronunciation?.[form];
  const slot = `variantPronunciation.${form}`;

  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-2.5 py-0.5 text-sm text-slate-800">
      <span>{form}</span>
      {ipa !== undefined && (
        <>
          <span className="text-xs text-slate-600">{ipa}</span>
          <AudioButton
            wordId={lemma.wordId}
            slot={slot}
            variant={0}
            ariaLabel={`Play alternative form ${form}`}
            ipa={ipa}
            large={false}
          />
        </>
      )}
    </span>
  );
}

function WordLinkList({
  title,
  wordIds,
  onOpenWord,
}: {
  title: string;
  wordIds: number[];
  onOpenWord: ((wordId: number) => void) | undefined;
}) {
  const [words, setWords] = useState<Lemma[]>();

  useEffect(() => {
    if (wordIds.length === 0) return undefined;

    let active = true;
    setWords(undefined);
    (async () => {
      const loaded = await makeIpcCall('getWordsByIds', wordIds);
      if (active) setWords(loaded);
    })().catch((error) => {
      if (active) {
        console.error(error);
        setWords([]);
      }
    });

    return () => {
      active = false;
    };
  }, [wordIds]);

  if (wordIds.length === 0) return null;

  return (
    <Section title={title}>
      {words === undefined ? (
        <span className="text-sm text-slate-600">Loading…</span>
      ) : (
        <div className="flex flex-wrap gap-2">
          {words.map((word) => (
            <button
              key={word.wordId}
              type="button"
              className="rounded-md bg-slate-200 px-3 py-1.5 text-left text-sm text-slate-800 transition-colors hover:bg-white disabled:cursor-default disabled:hover:bg-slate-200"
              disabled={onOpenWord === undefined}
              onClick={() => onOpenWord?.(word.wordId)}
            >
              <span className="font-semibold">{word.word}</span>{' '}
              <span className="text-slate-600">
                {word.english[0] ?? describeWordType(word)}
              </span>
            </button>
          ))}
        </div>
      )}
    </Section>
  );
}

function MetadataSections({
  lemma,
  onOpenWord,
}: {
  lemma: Lemma;
  onOpenWord: ((wordId: number) => void) | undefined;
}) {
  const { metadata } = lemma;
  if (metadata === undefined) return null;

  const accepted = metadata.aliases ?? [];
  const searchOnly = metadata.searchAliases ?? [];
  const conditional = metadata.contextualAliases ?? [];
  const usageNotes = metadata.usageNotes ?? [];
  const { guidance } = metadata;

  return (
    <>
      {(accepted.length > 0 ||
        searchOnly.length > 0 ||
        conditional.length > 0) && (
        <Section title="Variants">
          {accepted.length > 0 && (
            <div className="mb-3">
              <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-600">
                Accepted alternatives
              </div>
              <div className="flex flex-wrap gap-1.5">
                {accepted.map((form) => (
                  <MetadataVariant key={form} lemma={lemma} form={form} />
                ))}
              </div>
            </div>
          )}
          {searchOnly.length > 0 && (
            <div className="mb-3">
              <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-600">
                Search variants
              </div>
              <div className="flex flex-wrap gap-1.5">
                {searchOnly.map((form) => (
                  <MetadataVariant key={form} lemma={lemma} form={form} />
                ))}
              </div>
            </div>
          )}
          {conditional.length > 0 && (
            <div>
              <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-600">
                Conditional alternatives
              </div>
              <ul className="space-y-2">
                {conditional.map((alias) => (
                  <li key={alias.form}>
                    <MetadataVariant lemma={lemma} form={alias.form} />
                    <div className="mt-0.5 text-xs text-slate-600">
                      {alias.condition}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Section>
      )}
      {usageNotes.length > 0 && (
        <Section title="Dictionary usage notes">
          <dl className="space-y-2 text-sm">
            {usageNotes.map((note) => (
              <div key={`${note.usage}-${note.en}-${note.de}`}>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                  {note.usage}
                </dt>
                <dd>
                  <span className="text-slate-800">{note.en}</span>
                  <span className="text-slate-600"> / {note.de}</span>
                </dd>
              </div>
            ))}
          </dl>
        </Section>
      )}
      {guidance !== undefined && guidance.length > 0 && (
        <Section title="Editorial note (English)">
          <p className="text-sm text-slate-700">{guidance}</p>
        </Section>
      )}
      <WordLinkList
        title="Other meanings"
        wordIds={metadata.otherReadingIds ?? []}
        onOpenWord={onOpenWord}
      />
      <WordLinkList
        title="See also"
        wordIds={metadata.usageReferenceIds ?? []}
        onOpenWord={onOpenWord}
      />
    </>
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
  const lemma = useContext(WordLemmaContext);
  const variants =
    value === undefined ? [] : Array.isArray(value) ? value : [value];

  if (variants.length === 0) {
    return <span className="text-slate-600">—</span>;
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-x-1 gap-y-1">
      {variants.map((variant, index) => (
        <span key={variant} className="inline-flex items-center gap-1">
          {index > 0 && <span className="text-slate-600">/</span>}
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
                ipa={
                  lemma === undefined
                    ? undefined
                    : resolveAudioIpa(lemma, slot, index)
                }
                large={false}
              />
            </>
          ) : (
            <span className="text-slate-600">—</span>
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
  slotRoot,
}: {
  wordId: number;
  label: string;
  forms: PersonalForms | undefined;
  tenseType: InflectionTypeTime | InflectionTypeImperative;
  highlightType: InflectionType | undefined;
  slotRoot: string;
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
          slot={`${slotRoot}.${tenseType}.${key}`}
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
  slotRoot,
}: {
  wordId: number;
  ariaLabel: string;
  rows: ConjugationRowData[];
  highlightType: InflectionType | undefined;
  slotRoot: string;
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
              slotRoot={slotRoot}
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
      <h3 className="px-3 py-2 text-sm font-semibold text-slate-800">
        {title}
      </h3>
      <div className="border-t border-slate-300 p-3">{children}</div>
    </section>
  );
}

function VerbForms({
  wordId,
  conjugation,
  highlightType,
  slotRoot,
}: {
  wordId: number;
  conjugation: Conjugation<WordVariant>;
  highlightType: InflectionType | undefined;
  slotRoot: string;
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
          slot={`${slotRoot}.infinitivo`}
          value={conjugation.infinitivo}
          isHighlighted={highlightType === 'infinitivo'}
        />
        <FormRow
          wordId={wordId}
          label="Gerund"
          slot={`${slotRoot}.gerundio`}
          value={conjugation.gerundio}
          isHighlighted={highlightType === 'gerundio'}
        />
        <h4 className="mb-1 mt-4 text-sm font-semibold text-slate-700">
          Participle
        </h4>
        <DeclensionMatrix
          wordId={wordId}
          label="Participle forms"
          maleSingular={conjugation.participio?.maleSingular}
          femaleSingular={conjugation.participio?.femaleSingular}
          malePlural={conjugation.participio?.malePlural}
          femalePlural={conjugation.participio?.femalePlural}
          highlightType={highlightType}
          slotRoot={`${slotRoot}.participio`}
        />
      </VerbSection>
      <VerbSection title="Indicative">
        <ConjugationTable
          wordId={wordId}
          ariaLabel="Indicative conjugation"
          rows={indicativeRows}
          highlightType={highlightType}
          slotRoot={slotRoot}
        />
      </VerbSection>
      <VerbSection title="Subjunctive">
        <ConjugationTable
          wordId={wordId}
          ariaLabel="Subjunctive conjugation"
          rows={subjunctiveRows}
          highlightType={highlightType}
          slotRoot={slotRoot}
        />
      </VerbSection>
      <VerbSection title="Imperative">
        <ConjugationTable
          wordId={wordId}
          ariaLabel="Imperative conjugation"
          rows={imperativeRows}
          highlightType={highlightType}
          slotRoot={slotRoot}
        />
      </VerbSection>
      <VerbSection title="Personal infinitive">
        <ConjugationTable
          wordId={wordId}
          ariaLabel="Personal infinitive conjugation"
          rows={personalInfinitiveRows}
          highlightType={highlightType}
          slotRoot={slotRoot}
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
          slotRoot="conjugation"
        />
      );

    case 'phrase':
      if (lemma.phrase.kind === 'fixed') {
        return (
          <Section title="Phrase">
            <p className="text-sm text-slate-700">
              Fixed expression, learned as a single unit.
            </p>
          </Section>
        );
      }
      return (
        <VerbForms
          wordId={lemma.wordId}
          conjugation={lemma.phrase.conjugation}
          highlightType={highlightType}
          slotRoot="phrase.conjugation"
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

function areTranslationsEqual(first: string[], second: string[]): boolean {
  return (
    first.length === second.length &&
    first.every((translation, index) => translation === second[index])
  );
}

function getUniqueStringEntries(
  values: string[],
): { key: string; text: string }[] {
  const counts = new Map<string, number>();

  return values.map((value) => {
    const count = counts.get(value) ?? 0;
    counts.set(value, count + 1);
    return { key: `${value}-${count}`, text: value };
  });
}

function TranslationEditor({
  wordId,
  label,
  language,
  originalTranslations,
}: {
  wordId: number;
  label: string;
  language: TranslationLanguage;
  originalTranslations: string[];
}) {
  const {
    english,
    german,
    errors,
    isLoading,
    dataDirectory,
    saveTranslation,
    resetTranslation,
  } = useTranslationsContext();
  const overrides = language === 'english' ? english : german;
  const override = overrides[wordId];
  const effectiveTranslations = override ?? originalTranslations;
  const savedText = effectiveTranslations.join('\n');
  const languageError = errors[language];

  const [value, setValue] = useState(savedText);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | undefined>();

  useEffect(() => {
    setValue(savedText);
    setSaveError(undefined);
  }, [savedText, wordId, language]);

  useEffect(() => {
    setIsEditing(false);
    setSaveError(undefined);
  }, [wordId, language]);

  const hasDataDirectory = dataDirectory !== undefined;
  const canEdit = hasDataDirectory && languageError === undefined && !isLoading;
  const parsedTranslations = parseTranslationText(value);
  const canSave =
    canEdit &&
    !isSaving &&
    !areTranslationsEqual(parsedTranslations, effectiveTranslations);
  const canReset = canEdit && !isSaving && override !== undefined;

  const handleEdit = () => {
    setValue(savedText);
    setSaveError(undefined);
    setIsEditing(true);
  };

  const handleCancel = () => {
    setValue(savedText);
    setSaveError(undefined);
    setIsEditing(false);
  };

  const handleSave = async () => {
    setSaveError(undefined);
    setIsSaving(true);

    try {
      await saveTranslation(wordId, language, parsedTranslations);
      setIsEditing(false);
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

  const handleReset = async () => {
    setSaveError(undefined);
    setIsSaving(true);

    try {
      await resetTranslation(wordId, language);
      setIsEditing(false);
    } catch (resetFailure) {
      setSaveError(
        resetFailure instanceof Error
          ? resetFailure.message
          : String(resetFailure),
      );
    } finally {
      setIsSaving(false);
    }
  };

  const editButton = (
    <PencilButton
      label={`Edit ${label.toLowerCase()} translations`}
      disabled={!canEdit}
      onClick={handleEdit}
    />
  );

  return (
    <div>
      <div className="flex items-center gap-2">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-600">
          {label}
        </h4>
        {!isEditing && editButton}
      </div>
      {isEditing ? (
        <>
          <textarea
            aria-label={`${label} translations`}
            className="mt-1.5 min-h-20 w-full rounded-md border border-slate-400 bg-white px-3 py-2 text-sm shadow-inner focus:border-slate-600 focus:outline-none focus:ring-2 focus:ring-slate-500/40 disabled:opacity-60"
            rows={3}
            autoFocus
            spellCheck="false"
            value={value}
            disabled={!canEdit || isSaving}
            onChange={(event) => {
              setValue(event.target.value);
              setSaveError(undefined);
            }}
          />
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="rounded-md bg-slate-700 px-3 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-slate-600 disabled:opacity-60"
              disabled={!canSave}
              onClick={() => {
                handleSave().catch(console.error);
              }}
            >
              {isSaving ? 'Saving…' : 'Confirm'}
            </button>
            <button
              type="button"
              className="rounded-md border border-slate-400 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60"
              disabled={isSaving}
              onClick={handleCancel}
            >
              Cancel
            </button>
            <button
              type="button"
              className="rounded-md border border-slate-400 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60"
              disabled={!canReset}
              onClick={() => {
                handleReset().catch(console.error);
              }}
            >
              Reset
            </button>
          </div>
        </>
      ) : effectiveTranslations.length > 0 ? (
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {getUniqueStringEntries(effectiveTranslations).map(
            ({ key, text }) => (
              <span
                key={key}
                className="rounded-full bg-slate-200 px-2.5 py-0.5 text-sm text-slate-800"
              >
                {text}
              </span>
            ),
          )}
        </div>
      ) : (
        <div className="mt-1 text-slate-600">—</div>
      )}
      {languageError !== undefined && (
        <p className="mt-2 text-sm text-red-800">{languageError}</p>
      )}
      {saveError !== undefined && (
        <p className="mt-2 text-sm text-red-800">{saveError}</p>
      )}
    </div>
  );
}

function TranslationsSection({ lemma }: { lemma: Lemma }) {
  const { dataDirectory } = useTranslationsContext();

  return (
    <Section title="Translations">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
        <TranslationEditor
          wordId={lemma.wordId}
          label="English"
          language="english"
          originalTranslations={lemma.english}
        />
        <TranslationEditor
          wordId={lemma.wordId}
          label="German"
          language="german"
          originalTranslations={lemma.german ?? []}
        />
      </div>
      {dataDirectory === undefined && (
        <p className="mt-2 text-sm text-slate-600">
          Set a data directory in Settings to edit translations.
        </p>
      )}
    </Section>
  );
}

export default function WordDetails({
  item,
  navigation,
  onOpenWord,
  onClose,
}: WordDetailsProps) {
  const { lemma } = item;
  const inflectionDescription = describeInflectionType(item.inflectionType);
  const headwordIpa = resolveAudioIpa(lemma, 'head', 0);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [lemma.wordId]);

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
    <WordLemmaContext.Provider value={lemma}>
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
                <div className="flex flex-wrap items-baseline gap-2">
                  <h2
                    id="word-details-title"
                    className="text-2xl font-semibold text-slate-900"
                  >
                    {lemma.word}
                  </h2>
                  {headwordIpa !== undefined && (
                    <span className="text-base text-slate-600">
                      {headwordIpa}
                    </span>
                  )}
                </div>
                <AudioButton
                  wordId={lemma.wordId}
                  slot="head"
                  variant={0}
                  ariaLabel={`Play headword ${lemma.word}`}
                  ipa={headwordIpa}
                  large
                />
                <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-sm font-medium text-slate-600">
                  {describeWordType(lemma)}
                </span>
                <span className="font-mono text-xs tabular-nums text-slate-600">
                  Word ID {lemma.wordId}
                </span>
              </div>
              {inflectionDescription !== undefined && (
                <div className="mt-2 text-sm text-slate-600">
                  Showing{' '}
                  <span className="font-semibold text-slate-800">
                    {item.word ?? lemma.word}
                  </span>{' '}
                  — {inflectionDescription}
                </div>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {navigation !== undefined && (
                <>
                  <button
                    type="button"
                    aria-label="Previous word"
                    className="rounded-md bg-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                    disabled={!navigation.hasPrevious}
                    onClick={navigation.onPrevious}
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    aria-label="Next word"
                    className="rounded-md bg-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                    disabled={!navigation.hasNext}
                    onClick={navigation.onNext}
                  >
                    Next
                  </button>
                </>
              )}
              <button
                type="button"
                aria-label="Close word details"
                className="rounded-md bg-slate-400 px-3 py-1 text-2xl leading-none hover:bg-slate-300"
                onClick={onClose}
                autoFocus
              >
                ×
              </button>
            </div>
          </div>

          <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto p-6">
            <div className="grid gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
              <div className="space-y-5">
                <TranslationsSection lemma={lemma} />
                {lemma.examples !== undefined && (
                  <Section title="Examples">
                    <ul className="space-y-1.5 text-sm text-slate-800">
                      {lemma.examples.map((example) => (
                        <li
                          key={`${example.sentence}-${example.answer}`}
                          className="rounded-md bg-slate-200/70 px-3 py-2"
                        >
                          <ExampleSentenceText example={example} showAnswer />
                        </li>
                      ))}
                    </ul>
                  </Section>
                )}
                <UsageEditor wordId={lemma.wordId} />
                <MetadataSections lemma={lemma} onOpenWord={onOpenWord} />
              </div>

              <div className="min-w-0">
                <LemmaForms lemma={lemma} highlightType={item.inflectionType} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </WordLemmaContext.Provider>
  );
}
