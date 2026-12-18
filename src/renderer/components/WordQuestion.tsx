import { useMemo, useRef, useState } from 'react';
import { useUnitContext } from '../contexts/unit';
import { useUsageContext } from '../contexts/usage';
import UnitStatistcs from './UnitStatistcs';
import { describeWordType } from '../helpers/words';

export default function WordQuestion() {
  const {
    currentUnit,
    currentAnswers,
    correctPreviousAnswer,
    previousGivenAnswer,
    previousAnswerWasCorrect,
    cancelUnit,
    submitAnswer,
    undoAnswer,
  } = useUnitContext();
  const { usages } = useUsageContext();

  const [input, setInput] = useState<string>('');
  const inputRef = useRef<HTMLInputElement>(null);

  const currentWord =
    currentUnit?.phase === 'review'
      ? currentUnit.reviewWord
      : currentUnit?.remainingWords[0];

  const wordType = useMemo(() => {
    if (currentWord === undefined) return undefined;
    return describeWordType(currentWord.word);
  }, [currentWord?.word]);

  const usage =
    currentWord === undefined ? undefined : usages[currentWord.word.wordId];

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
        return 'basic word';
    }

    throw new Error('Unreachable');
  }, [currentAnswers, currentWord]);

  const handleSubmit = () => {
    const answer = input.trim();
    if (answer.length === 0) return;
    submitAnswer(answer);
    setInput('');
    inputRef.current?.focus();
  };

  if (!currentUnit) return null;

  const completed = currentUnit.noOfWords - currentUnit.remainingWords.length;
  const progressPercent =
    currentUnit.noOfWords > 0
      ? Math.round((completed / currentUnit.noOfWords) * 100)
      : 0;

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col px-4 pt-20">
      <div className="w-full rounded-md bg-slate-300 bg-opacity-80 p-5 shadow-xl">
        <div className="mb-4 border-b border-slate-400/50 pb-3">
          {currentUnit.phase === 'review' ? (
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Review
              </span>
              <span className="rounded-full bg-amber-300/80 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                {currentUnit.wrongForms.length} remaining
              </span>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Session progress
                </span>
                <span className="text-sm font-medium tabular-nums text-slate-700">
                  {completed}/{currentUnit.noOfWords} words completed
                </span>
              </div>
              <div
                className="mt-2 h-2 overflow-hidden rounded-full bg-slate-400/60"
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
          <>
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
                <span aria-hidden="true" className="text-base">
                  {currentWord.sourceTranslation === 'english' ? '🇺🇸' : '🇩🇪'}
                </span>
                <span>
                  {currentWord.sourceTranslation === 'english'
                    ? 'English'
                    : 'German'}
                </span>
              </div>
              <div className="mt-1 text-2xl font-bold">
                {(currentWord.sourceTranslation === 'english'
                  ? currentWord.word.english
                  : currentWord.word.german ?? []
                ).map((translation) => (
                  <div key={translation}>{translation}</div>
                ))}
              </div>
              <div className="mt-1 text-sm italic text-slate-600">
                {wordType}
              </div>
              {usage !== undefined && (
                <div className="mt-1 whitespace-pre-wrap text-sm text-slate-700">
                  <span className="font-semibold">Usage:</span> {usage}
                </div>
              )}
            </div>

            <div className="mt-5">
              <div className="mb-3 flex flex-wrap items-center gap-2 text-slate-700">
                <span>Enter the</span>
                <span className="rounded-full bg-slate-400/40 px-2.5 py-1 text-sm font-semibold text-slate-800">
                  {prettyQuestion}
                </span>
                <span className="ml-auto text-xs font-medium text-slate-500">
                  Question {(currentAnswers?.length ?? 0) + 1} of{' '}
                  {currentWord.questions.type === 'simpleQuestion'
                    ? 1
                    : currentWord.questions.questions.length}
                </span>
              </div>
              <div className="flex items-start gap-2">
                <span aria-hidden="true" className="pt-2 text-2xl font-bold">
                  🇧🇷
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex gap-2">
                    <input
                      spellCheck="false"
                      placeholder="Type your answer"
                      className="min-w-0 flex-1 rounded-md border border-slate-400 bg-white px-3 py-2 text-xl shadow-inner focus:border-slate-600 focus:outline-none focus:ring-2 focus:ring-slate-500/40"
                      onChange={(event) => setInput(event.target.value)}
                      value={input}
                      ref={inputRef}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          handleSubmit();
                        }
                      }}
                    />
                    <button
                      type="button"
                      className="shrink-0 rounded-md bg-slate-700 px-4 py-2 font-semibold text-white transition-colors hover:bg-slate-600 disabled:cursor-not-allowed disabled:opacity-40"
                      disabled={input.trim().length === 0}
                      onClick={handleSubmit}
                    >
                      Check
                    </button>
                  </div>
                  <div className="mt-2 text-xs text-slate-600">
                    Press Enter to check your answer.
                  </div>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="text-center">
            <h2 className="text-2xl font-bold">Congratulations!</h2>
            <p className="mt-1 text-sm text-slate-600">
              You finished this session.
            </p>
            {currentUnit?.statistics !== undefined && (
              <UnitStatistcs statistics={currentUnit?.statistics} />
            )}
            <button
              type="button"
              className="mt-4 rounded-md bg-slate-700 px-4 py-2 font-semibold text-white transition-colors hover:bg-slate-600"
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
                className={`rounded-md border-l-4 p-4 shadow-sm ${
                  previousAnswerWasCorrect
                    ? 'border-emerald-600 bg-emerald-50/90'
                    : 'border-red-500 bg-red-50/90'
                }`}
              >
                <div
                  className={`flex items-center gap-2 text-lg font-bold ${
                    previousAnswerWasCorrect
                      ? 'text-emerald-800'
                      : 'text-red-800'
                  }`}
                >
                  <span aria-hidden="true">
                    {previousAnswerWasCorrect ? '✓' : '✕'}
                  </span>
                  <span>
                    The previous answer was{' '}
                    {previousAnswerWasCorrect ? 'correct!' : 'wrong!'}
                  </span>
                </div>
                <dl className="mt-3 space-y-1 text-sm">
                  <div className="flex flex-wrap gap-x-2">
                    <dt className="text-slate-600">Answer given</dt>
                    <dd className="font-medium italic">
                      {previousGivenAnswer}
                    </dd>
                  </div>
                  <div className="flex flex-wrap gap-x-2">
                    <dt className="text-slate-600">Correct answers</dt>
                    <dd className="font-medium italic">
                      {typeof correctPreviousAnswer === 'string'
                        ? correctPreviousAnswer
                        : correctPreviousAnswer.join(', ')}
                    </dd>
                  </div>
                </dl>
                {currentUnit.phase === 'learning' && (
                  <button
                    type="button"
                    className="mt-4 rounded-md border border-slate-400 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                    disabled={previousAnswerWasCorrect}
                    onClick={() => {
                      undoAnswer();
                      inputRef.current?.focus();
                    }}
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
