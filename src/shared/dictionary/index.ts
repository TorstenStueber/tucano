import { Lemma } from './lemma';

export type InflectionTypeDeclination =
  | 'maleSingular'
  | 'femaleSingular'
  | 'malePlural'
  | 'femalePlural';

export type InflectionTypeTime =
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

export type InflectionTypeImperative =
  | 'imperativoAfirmativo'
  | 'imperativoNegativo';

export type InflectionSubypeTime = 'eu' | 'ele' | 'nós' | 'eles';
export type InflectionSubypeImperative = 'ele' | 'nós' | 'eles';

export type InflectionType =
  | InflectionTypeDeclination
  | 'simple'
  | 'infinitivo'
  | 'gerundio'
  | { type: 'participio'; subType: InflectionTypeDeclination }
  | { type: InflectionTypeTime; subType: InflectionSubypeTime }
  | { type: InflectionTypeImperative; subType: InflectionSubypeImperative };

export interface ReverseIndexItem {
  word: string;
  normalized: string;
  lemma: Lemma;
  inflectionType: InflectionType;
  match: SearchMatch;
  condition?: string;
}

export type SearchMatch = 'form' | 'alias' | 'searchAlias' | 'contextualAlias';
