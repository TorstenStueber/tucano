import { useEffect, useMemo, useRef, useState } from 'react';
import { resolveQuestionAudioSlot } from '../../shared/audio';
import makeIpcCall from '../helpers/ipcCall';
import { playAudioDataUrl, stopAudioPlayback } from '../helpers/audioPlayback';
import { useUnitContext } from '../contexts/unit';
import { useTranslationsContext } from '../contexts/translations';
import { useUsageContext } from '../contexts/usage';
import UnitStatistcs from './UnitStatistcs';
import ExampleSentenceText from './ExampleSentenceText';
import { describeWordType } from '../helpers/words';

interface PendingAudio {
  wordId: number;
  slot: string;
  variant: number;
}

export default function WordQuestion() {
  const {
    currentUnit,
    currentAnswers,
    correctPreviousAnswer,
    previousGivenAnswer,
    previousAnswerWasCorrect,
    canUndo,
    cancelUnit,
    submitAnswer,
    undoAnswer,
  } = useUnitContext();
  const { usages } = useUsageContext();
  const { english: englishOverrides, german: germanOverrides } =
    useTranslationsContext();

  const [input, setInput] = useState<string>('');
  const inputRef = useRef<HTMLInputElement>(null);
  const [pendingAudio, setPendingAudio] = useState<PendingAudio | undefined>();
  const audioAttempt = useRef(0);

  const currentWord =
    currentUnit?.phase === 'review'
      ? currentUnit.reviewWord
      : currentUnit?.remainingWords[0];
  const currentWordId = currentWord?.word.wordId;

  useEffect(() => {
    if (currentWordId === undefined) return;
    makeIpcCall('touchRecentWord', currentWordId).catch(console.error);
  }, [currentWordId]);

  const wordType = useMemo(() => {
    if (currentWord === undefined) return undefined;
    return describeWordType(currentWord.word);
  }, [currentWord?.word]);

  const usage =
    currentWord === undefined ? undefined : usages[currentWord.word.wordId];
  const usageNotes =
    currentWord === undefined
      ? []
      : currentWord.word.metadata?.usageNotes ?? [];
  const translations =
    currentWord === undefined
      ? []
      : currentWord.sourceTranslation === 'english'
      ? englishOverrides[currentWord.word.wordId] ?? currentWord.word.english
      : germanOverrides[currentWord.word.wordId] ??
        currentWord.word.german ??
        [];

  const prettyQuestion = useMemo(() => {
    if (!currentWord) return undefined;

    switch (currentWord.questions.type) {
      case 'singleGenderNounQuestion':
        {
          const question =
            currentWord.questions.questions[currentAnswers?.length ?? 0];
          switch (question) {
            case 'singular':
              return 'singular form with article';
            case 'plural':
              return 'plural form with article';
          }
        }
        break;

      case 'declinationQuestion':
        {
          const question =
            currentWord.questions.questions[currentAnswers?.length ?? 0];

          const addendum =
            currentWord.word.type === 'noun' ? ' with article' : '';

          switch (question) {
            case 'maleSingular':
              return `male singular form${addendum}`;
            case 'femaleSingular':
              return `female singular form${addendum}`;
            case 'malePlural':
              return `male plural form${addendum}`;
            case 'femalePlural':
              return `female plural form${addendum}`;
          }
        }
        break;

      case 'verbQuestion':
        {
          const question =
            currentWord.questions.questions[currentAnswers?.length ?? 0];

          if (question === 'infinitivo') return 'infinitive form';
          if (question === 'gerundio') return 'gerund form';

          let mainForm: string;
          switch (question.type) {
            case 'participio':
              mainForm = 'participio';
              break;
            case 'indicativoPresente':
              mainForm = 'indicativo presente';
              break;
            case 'indicativoPreteritoImperfeito':
              mainForm = 'indicativo preterito imperfeito';
              break;
            case 'indicativoPreteritoPerfeito':
              mainForm = 'indicativo preterito perfeito';
              break;
            case 'indicativoPreteritoMaisQuePerfeito':
              mainForm = 'indicativo preterito mais que perfeito';
              break;
            case 'futuroDePresente':
              mainForm = 'futuro de presente';
              break;
            case 'futuroDePreterito':
              mainForm = 'futuro de preterito';
              break;
            case 'subjunctivoPresente':
              mainForm = 'subjunctivo presente';
              break;
            case 'subjunctivoPreteritoImperfeito':
              mainForm = 'subjunctivo preterito imperfeito';
              break;
            case 'subjunctivoFuturo':
              mainForm = 'subjunctivo futuro';
              break;
            case 'infinitivoPessoal':
              mainForm = 'infinitivo pessoal';
              break;
            case 'imperativoAfirmativo':
              mainForm = 'imperativo afirmativo';
              break;
            case 'imperativoNegativo':
              mainForm = 'imperativo negativo';
              break;
          }

          switch (question.type) {
            case 'participio':
              switch (question.subType) {
                case 'maleSingular':
                  return `${mainForm}: male singular form`;
                case 'femaleSingular':
                  return `${mainForm}: female singular form`;
                case 'malePlural':
                  return `${mainForm}: male plural form`;
                case 'femalePlural':
                  return `${mainForm}: female plural form`;
              }
              break;

            case 'indicativoPresente':
            case 'indicativoPreteritoImperfeito':
            case 'indicativoPreteritoPerfeito':
            case 'indicativoPreteritoMaisQuePerfeito':
            case 'futuroDePresente':
            case 'futuroDePreterito':
            case 'subjunctivoPresente':
            case 'subjunctivoPreteritoImperfeito':
            case 'subjunctivoFuturo':
            case 'infinitivoPessoal':
              switch (question.subType) {
                case 'eu':
                  return `${mainForm}: for eu`;
                case 'ele':
                  return `${mainForm}: for ele`;
                case 'nós':
                  return `${mainForm}: for nós`;
                case 'eles':
                  return `${mainForm}: for eles`;
              }
              break;

            case 'imperativoAfirmativo':
            case 'imperativoNegativo':
              switch (question.subType) {
                case 'ele':
                  return `${mainForm}: for ele`;
                case 'nós':
                  return `${mainForm}: for nós`;
                case 'eles':
                  return `${mainForm}: for eles`;
              }
              break;
          }
        }
        break;

      case 'simpleQuestion':
        return currentWord.word.type === 'phrase' ? 'phrase' : 'basic word';
    }

    throw new Error('Unreachable');
  }, [currentAnswers, currentWord]);

  const handleSubmit = () => {
    const answer = input.trim();
    if (answer.length === 0) return;

    const audioQuestion =
      currentWord === undefined
        ? undefined
        : {
            wordId: currentWord.word.wordId,
            slot: resolveQuestionAudioSlot(
              currentWord.word,
              currentWord.questions,
              currentAnswers?.length ?? 0,
            ),
          };
    audioAttempt.current += 1;
    const attempt = audioAttempt.current;

    submitAnswer(answer)
      .then((result) => {
        if (audioAttempt.current !== attempt) return result;
        if (audioQuestion?.slot === undefined) {
          setPendingAudio(undefined);
          return result;
        }

        const variant =
          result.isCorrect && Array.isArray(result.correctAnswers)
            ? Math.max(0, result.correctAnswers.indexOf(answer))
            : 0;
        setPendingAudio({
          wordId: audioQuestion.wordId,
          slot: audioQuestion.slot,
          variant,
        });
        return result;
      })
      .catch(console.error);

    setInput('');
    inputRef.current?.focus();
  };

  const handleUndo = () => {
    audioAttempt.current += 1;
    setPendingAudio(undefined);
    stopAudioPlayback();
    undoAnswer();
    inputRef.current?.focus();
  };

  useEffect(() => {
    if (pendingAudio === undefined) return undefined;

    let cancelled = false;
    (async () => {
      try {
        const clip = await makeIpcCall('getAudioClip', {
          wordId: pendingAudio.wordId,
          slot: pendingAudio.slot,
          variant: pendingAudio.variant,
        });
        if (!cancelled) {
          await playAudioDataUrl(clip.dataUrl);
        }
      } catch (error) {
        if (!cancelled) {
          console.error(error);
        }
      }
    })().catch(console.error);

    return () => {
      cancelled = true;
    };
  }, [pendingAudio]);

  if (!currentUnit) return null;

  const completed = currentUnit.noOfWords - currentUnit.remainingWords.length;
  const progressPercent =
    currentUnit.noOfWords > 0
      ? Math.round((completed / currentUnit.noOfWords) * 100)
      : 0;

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col px-4 pt-20">
      <div className="w-full rounded-md bg-slate-300 bg-opacity-80 p-6 shadow-xl">
        <div className="mb-5">
          {currentUnit.phase === 'review' ? (
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Review
              </span>
              <span className="text-sm tabular-nums text-slate-600">
                {currentUnit.wrongForms.length} remaining
              </span>
            </div>
          ) : (
            <>
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Session progress
                </span>
                <span className="text-sm tabular-nums text-slate-600">
                  {completed} of {currentUnit.noOfWords} words
                </span>
              </div>
              <div
                className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-400/50"
                role="progressbar"
                aria-label="Session progress"
                aria-valuemin={0}
                aria-valuemax={currentUnit.noOfWords}
                aria-valuenow={completed}
              >
                <div
                  className="h-full rounded-full bg-slate-700 transition-all"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </>
          )}
        </div>
        {currentWord ? (
          <div className="space-y-5">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-600">
                <span aria-hidden="true" className="text-base leading-none">
                  {currentWord.sourceTranslation === 'english' ? '🇺🇸' : '🇩🇪'}
                </span>
                <span>
                  {currentWord.sourceTranslation === 'english'
                    ? 'English'
                    : 'German'}
                </span>
              </div>
              <div className="mt-2 space-y-1 text-2xl font-semibold leading-snug text-slate-900">
                {translations.map((translation, index) => (
                  // eslint-disable-next-line react/no-array-index-key
                  <div key={`${translation}-${index}`}>{translation}</div>
                ))}
              </div>
              <div className="mt-2 text-sm text-slate-600">{wordType}</div>
              {(usage !== undefined || usageNotes.length > 0) && (
                <div className="mt-4 space-y-1.5 text-sm leading-relaxed text-slate-700">
                  {usage !== undefined && (
                    <p className="whitespace-pre-wrap">
                      <span className="font-medium text-slate-600">Usage:</span>{' '}
                      {usage}
                    </p>
                  )}
                  {usageNotes.map((note) => (
                    <p key={`${note.usage}-${note.en}-${note.de}`}>
                      <span className="font-medium text-slate-600">
                        {note.usage}:
                      </span>{' '}
                      {currentWord.sourceTranslation === 'english'
                        ? note.en
                        : note.de}
                    </p>
                  ))}
                </div>
              )}
            </div>

            {currentWord.word.examples !== undefined && (
              <div className="rounded-md bg-white/60 px-4 py-3">
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Examples
                </div>
                <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-slate-700">
                  {currentWord.word.examples.map((example) => (
                    <li key={`${example.sentence}-${example.answer}`}>
                      <ExampleSentenceText
                        example={example}
                        showAnswer={false}
                      />
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="border-t border-slate-400/40 pt-5">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Requested form
                </span>
                <span className="text-xs tabular-nums text-slate-600">
                  Question {(currentAnswers?.length ?? 0) + 1} of{' '}
                  {currentWord.questions.type === 'simpleQuestion'
                    ? 1
                    : currentWord.questions.questions.length}
                </span>
              </div>
              <div className="mt-1 text-lg font-semibold text-slate-900">
                {prettyQuestion}
              </div>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <div className="relative min-w-0 flex-1">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-base leading-none"
                  >
                    🇧🇷
                  </span>
                  <input
                    spellCheck="false"
                    aria-label={`Answer: ${prettyQuestion}`}
                    placeholder="Type the Portuguese answer"
                    className="h-11 w-full rounded-md border border-slate-400 bg-white pl-11 pr-3 text-base shadow-inner placeholder:text-slate-600 focus:border-slate-600 focus:outline-none focus:ring-2 focus:ring-slate-500/40"
                    onChange={(event) => setInput(event.target.value)}
                    value={input}
                    ref={inputRef}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        handleSubmit();
                      }
                    }}
                  />
                </div>
                <button
                  type="button"
                  className="h-11 shrink-0 rounded-md bg-slate-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-slate-600 disabled:cursor-not-allowed disabled:opacity-40 sm:w-24"
                  disabled={input.trim().length === 0}
                  onClick={handleSubmit}
                >
                  Check
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="py-4 text-center">
            <h2 className="text-xl font-semibold text-slate-900">
              Session complete
            </h2>
            {currentUnit?.statistics !== undefined && (
              <UnitStatistcs statistics={currentUnit?.statistics} />
            )}
            <button
              type="button"
              className="mt-5 h-10 rounded-md bg-slate-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-slate-600"
              onClick={() => cancelUnit()}
            >
              Finish
            </button>
          </div>
        )}

        {previousAnswerWasCorrect !== undefined &&
          correctPreviousAnswer !== undefined &&
          previousGivenAnswer !== undefined && (
            <div className="mt-5 border-t border-slate-400/50 pt-4">
              <div
                role="status"
                className={`rounded-md border p-4 ${
                  previousAnswerWasCorrect
                    ? 'border-emerald-300 bg-emerald-50/80'
                    : 'border-red-300 bg-red-50/80'
                }`}
              >
                <div
                  className={`flex items-center gap-2 text-sm font-semibold ${
                    previousAnswerWasCorrect
                      ? 'text-emerald-800'
                      : 'text-red-800'
                  }`}
                >
                  <span aria-hidden="true">
                    {previousAnswerWasCorrect ? '✓' : '✕'}
                  </span>
                  <span>
                    {previousAnswerWasCorrect ? 'Correct' : 'Incorrect'}
                  </span>
                </div>
                <dl className="mt-3 space-y-1.5 text-sm">
                  <div className="flex flex-wrap gap-x-2">
                    <dt className="text-slate-600">Your answer</dt>
                    <dd className="font-medium text-slate-800">
                      {previousGivenAnswer}
                    </dd>
                  </div>
                  <div className="flex flex-wrap gap-x-2">
                    <dt className="text-slate-600">Correct answers</dt>
                    <dd className="font-medium text-slate-800">
                      {typeof correctPreviousAnswer === 'string'
                        ? correctPreviousAnswer
                        : correctPreviousAnswer.join(', ')}
                    </dd>
                  </div>
                </dl>
                {canUndo && currentUnit.phase !== 'complete' && (
                  <button
                    type="button"
                    className="mt-4 h-9 rounded-md border border-slate-400 bg-white px-3.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                    disabled={previousAnswerWasCorrect}
                    onClick={handleUndo}
                  >
                    Undo answer
                  </button>
                )}
              </div>
            </div>
          )}
      </div>
    </div>
  );
}
