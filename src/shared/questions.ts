export type SingleGenderNounQuestionTypes = 'singular' | 'plural';
export interface SingleGenderNounQuestions {
  type: 'singleGenderNounQuestion';
  questions: SingleGenderNounQuestionTypes[];
}

export type DeclinationQuestionsTypes =
  | 'maleSingular'
  | 'femaleSingular'
  | 'malePlural'
  | 'femalePlural';
export interface DeclinationQuestions {
  type: 'declinationQuestion';
  questions: DeclinationQuestionsTypes[];
}

export type VerbParticipioQuestionTypes = DeclinationQuestionsTypes;
export type VerbConjugationTimeQuestionTypes = 'eu' | 'ele' | 'nós' | 'eles';
export type VerbConjugationImperativeQuestionTypes = 'ele' | 'nós' | 'eles';

export type VerbQuestionTypes =
  | 'infinitivo'
  | 'gerundio'
  | { type: 'participio'; subType: VerbParticipioQuestionTypes }
  | {
      type:
        | 'indicativoPresente'
        | 'indicativoPreteritoImperfeito'
        | 'indicativoPreteritoPerfeito'
        | 'indicativoPreteritoMaisQuePerfeito'
        | 'futuroDePresente'
        | 'futuroDePreterito'
        | 'subjunctivoPresente'
        | 'subjunctivoPreteritoImperfeito'
        | 'subjunctivoFuturo'
        | 'infinitivoPessoal';
      subType: VerbConjugationTimeQuestionTypes;
    }
  | {
      type: 'imperativoAfirmativo' | 'imperativoNegativo';
      subType: VerbConjugationImperativeQuestionTypes;
    };

export interface VerbQuestions {
  type: 'verbQuestion';
  questions: VerbQuestionTypes[];
}

export interface SimpleQuestions {
  type: 'simpleQuestion';
  questions: undefined;
}

export type WordQuestions =
  | SingleGenderNounQuestions
  | DeclinationQuestions
  | VerbQuestions
  | SimpleQuestions;

export function selectQuestion(
  questions: WordQuestions,
  questionIndex: number,
): WordQuestions {
  switch (questions.type) {
    case 'singleGenderNounQuestion': {
      const question = questions.questions.at(questionIndex);
      if (question === undefined) {
        throw new Error('Question index out of range');
      }

      return {
        type: 'singleGenderNounQuestion',
        questions: [question],
      };
    }

    case 'declinationQuestion': {
      const question = questions.questions.at(questionIndex);
      if (question === undefined) {
        throw new Error('Question index out of range');
      }

      return {
        type: 'declinationQuestion',
        questions: [question],
      };
    }

    case 'verbQuestion': {
      const question = questions.questions.at(questionIndex);
      if (question === undefined) {
        throw new Error('Question index out of range');
      }

      return {
        type: 'verbQuestion',
        questions: [question],
      };
    }

    case 'simpleQuestion':
      return questions;
  }

  throw new Error('Unreachable');
}
