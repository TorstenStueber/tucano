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
