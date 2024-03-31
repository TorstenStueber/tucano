import { useMemo, useRef, useState } from 'react';
import { useUnitContext } from '../contexts/unit';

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

  const [input, setInput] = useState<string>('');
  const inputRef = useRef<HTMLInputElement>(null);

  const currentWord = currentUnit?.remainingWords[0];

  const wordType = useMemo(() => {
    if (currentWord === undefined) return undefined;
    switch (currentWord.word.type) {
      case 'noun':
        return currentWord.word.declination.gender === 'bigender'
          ? 'Noun for both genders'
          : 'Noun';
      case 'verb':
        return 'Verb';
      case 'preposition':
        return 'Preposition';
      case 'conjunction':
        return 'Conjunction';
      case 'adverb':
        return 'Adverb';
      case 'interjection':
        return 'Interjection';
      case 'numeral':
        return 'Number';
      case 'simplePronoun':
      case 'fullPronoun':
      case 'pluralPronoun':
        return 'Pronoun';

      case 'article':
        return 'Article';
      case 'adjective':
        return 'Article';
      case 'determiner':
        return 'Determiner';
    }

    throw new Error('Unreachable');
  }, [currentWord?.word]);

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

  if (!currentUnit) return null;

  return (
    <div className="flex flex-col items-center justify-start pt-10">
      <div className="bg-opacity-80 rounded-md bg-slate-300 w-3/4 p-5 mb-4 text-center">
        {currentUnit.unit.length -
          currentUnit.remainingWords.length +
          (currentWord !== undefined ? 1 : 0)}
        /{currentUnit.unit.length} words
      </div>

      <div className="bg-opacity-80 rounded-md bg-slate-300 w-3/4 p-5 mb-10 ">
        {currentWord ? (
          <>
            <div className="flex justify-between items-start">
              <div>
                <div className="flex items-start">
                  <span className="pr-3 text-2xl align-middle">
                    {currentWord.sourceTranslation === 'english' ? '🇺🇸' : '🇩🇪'}
                  </span>
                  <div>
                    <div className="text-xl font-bold">
                      {currentWord.word[currentWord.sourceTranslation].map(
                        (translation) => (
                          <div key={translation}>{translation}</div>
                        ),
                      )}
                    </div>
                    <div className="mt-1 mb-5 italic">
                      {wordType}
                      {currentWord.word.usage !== undefined && (
                        <div className="mt-1 italic">
                          Usage: {currentWord.word.usage}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
              <div className="text-sm text-slate-600">
                Level {currentWord.progress.level}{' '}
              </div>
            </div>

            <div className="flex justify-stretch items-start">
              <span className="pr-3 text-2xl font-bold">🇧🇷</span>
              <div className="flex-grow">
                <div className="mb-3">
                  Enter the <strong>{prettyQuestion}</strong> (
                  {(currentAnswers?.length ?? 0) + 1}/
                  {currentWord.questions.type === 'simpleQuestion'
                    ? 1
                    : currentWord.questions.questions.length}
                  )
                </div>
                <input
                  spellCheck="false"
                  className="w-full text-xl p-2 focus-visible:outline-black"
                  onChange={(event) => setInput(event.target.value)}
                  value={input}
                  ref={inputRef}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      submitAnswer(input.trim());
                      setInput('');
                    }
                  }}
                />
              </div>
            </div>
          </>
        ) : (
          <div className="text-center">
            <span className="text-2xl font-bold">Congratulations!</span>
            <button
              type="button"
              className="p-4 mt-3 block bg-slate-400 mx-auto rounded-md"
              onClick={() => cancelUnit()}
            >
              Complete unit
            </button>
          </div>
        )}
      </div>

      {previousAnswerWasCorrect !== undefined &&
        correctPreviousAnswer !== undefined &&
        previousGivenAnswer !== undefined && (
          <div className="bg-opacity-80 rounded-md bg-slate-300 w-3/4 p-5">
            <div
              className={`text-lg font-bold ${
                previousAnswerWasCorrect ? 'text-green-700' : 'text-red-700'
              }`}
            >
              The previous answer was{' '}
              {previousAnswerWasCorrect ? 'correct!' : 'wrong!'}
            </div>
            <div>
              Answer given:{' '}
              <span className="italic">{previousGivenAnswer}</span>
            </div>
            <div>
              Correct answers:{' '}
              <span className="italic">
                {typeof correctPreviousAnswer === 'string'
                  ? correctPreviousAnswer
                  : correctPreviousAnswer.join(', ')}
              </span>
            </div>
            <button
              type="button"
              className={`p-4 mt-3 block bg-slate-400 mx-auto rounded-md ${
                previousAnswerWasCorrect ? 'opacity-40' : ''
              }`}
              disabled={previousAnswerWasCorrect}
              onClick={() => {
                undoAnswer();
                inputRef.current?.focus();
              }}
            >
              Undo answer
            </button>
          </div>
        )}
    </div>
  );
}
