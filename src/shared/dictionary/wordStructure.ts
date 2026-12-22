export interface NounDeclination<S> {
  gender: 'bigender' | 'female' | 'male';
  number: 'both' | 'onlySingular' | 'onlyPlural';
  maleSingular?: S;
  femaleSingular?: S;
  malePlural?: S;
  femalePlural?: S;
}

export interface WordStructureNoun<S> {
  type: 'noun';
  declination: NounDeclination<S>;
}

export interface WordStructureSimple<S> {
  type:
    | 'preposition'
    | 'conjunction'
    | 'adverb'
    | 'interjection'
    | 'numeral'
    | 'simplePronoun'
    | 'invariantDeterminer';
  standard: S;
}

export interface WordStructureStandardDeclination<S> {
  type: 'adjective' | 'determiner' | 'fullPronoun';
  maleSingular: S;
  femaleSingular: S;
  malePlural: S;
  femalePlural: S;
}

export interface WordStructurePluralPronoun<S> {
  type: 'pluralPronoun';
  malePlural: S;
  femalePlural: S;
}

export interface WordStructurePluralDeterminer<S> {
  type: 'pluralDeterminer';
  malePlural: S;
  femalePlural: S;
}

export interface ConjugationParticiple<S> {
  maleSingular?: S;
  femaleSingular?: S;
  malePlural?: S;
  femalePlural?: S;
}

export interface ConjugationTime<S> {
  eu?: S;
  ele?: S;
  nós?: S;
  eles?: S;
}

export interface ConjugationImperative<S> {
  ele?: S;
  nós?: S;
  eles?: S;
}

export interface Conjugation<S> {
  conjugationForm: string;
  infinitivo?: S;
  gerundio?: S;
  participio?: ConjugationParticiple<S>;
  indicativoPresente?: ConjugationTime<S>;
  indicativoPreteritoImperfeito?: ConjugationTime<S>;
  indicativoPreteritoPerfeito?: ConjugationTime<S>;
  indicativoPreteritoMaisQuePerfeito?: ConjugationTime<S>;
  futuroDePresente?: ConjugationTime<S>;
  futuroDePreterito?: ConjugationTime<S>;
  subjunctivoPresente?: ConjugationTime<S>;
  subjunctivoPreteritoImperfeito?: ConjugationTime<S>;
  subjunctivoFuturo?: ConjugationTime<S>;
  imperativoAfirmativo?: ConjugationImperative<S>;
  imperativoNegativo?: ConjugationImperative<S>;
  infinitivoPessoal?: ConjugationTime<S>;
}

export interface WordStructureVerb<S> {
  type: 'verb';
  conjugation: Conjugation<S>;
}

export type PhraseStructure<S> =
  | {
      kind: 'fixed';
      text: string;
      standard: S;
    }
  | {
      kind: 'verbal';
      verbWordId: number;
      suffix: string;
      separator: string;
      conjugation: Conjugation<S>;
    };

export interface WordStructurePhrase<S> {
  type: 'phrase';
  phrase: PhraseStructure<S>;
}

export type WordStructure<S> =
  | WordStructureNoun<S>
  | WordStructureVerb<S>
  | WordStructureSimple<S>
  | WordStructurePhrase<S>
  | WordStructureStandardDeclination<S>
  | WordStructurePluralPronoun<S>
  | WordStructurePluralDeterminer<S>;

function cloneNounDeclination<S>(
  value: NounDeclination<S>,
  baseClone: (base: S) => S,
): NounDeclination<S> {
  return {
    gender: value.gender,
    number: value.number,
    maleSingular:
      value.maleSingular !== undefined
        ? baseClone(value.maleSingular)
        : undefined,
    femaleSingular:
      value.femaleSingular !== undefined
        ? baseClone(value.femaleSingular)
        : undefined,
    malePlural:
      value.malePlural !== undefined ? baseClone(value.malePlural) : undefined,
    femalePlural:
      value.femalePlural !== undefined
        ? baseClone(value.femalePlural)
        : undefined,
  };
}

function cloneWordStructureNoun<S>(
  value: WordStructureNoun<S>,
  baseClone: (base: S) => S,
): WordStructureNoun<S> {
  return {
    type: value.type,
    declination: cloneNounDeclination(value.declination, baseClone),
  };
}

function cloneWordStructureSimple<S>(
  value: WordStructureSimple<S>,
  baseClone: (base: S) => S,
): WordStructureSimple<S> {
  return {
    type: value.type,
    standard: baseClone(value.standard),
  };
}

function cloneWordStructureStandardDeclination<S>(
  value: WordStructureStandardDeclination<S>,
  baseClone: (base: S) => S,
): WordStructureStandardDeclination<S> {
  return {
    type: value.type,
    maleSingular: baseClone(value.maleSingular),
    femaleSingular: baseClone(value.femaleSingular),
    malePlural: baseClone(value.malePlural),
    femalePlural: baseClone(value.femalePlural),
  };
}

function cloneWordStructurePluralPronoun<S>(
  value: WordStructurePluralPronoun<S>,
  baseClone: (base: S) => S,
): WordStructurePluralPronoun<S> {
  return {
    type: value.type,
    malePlural: baseClone(value.malePlural),
    femalePlural: baseClone(value.femalePlural),
  };
}

function cloneWordStructurePluralDeterminer<S>(
  value: WordStructurePluralDeterminer<S>,
  baseClone: (base: S) => S,
): WordStructurePluralDeterminer<S> {
  return {
    type: value.type,
    malePlural: baseClone(value.malePlural),
    femalePlural: baseClone(value.femalePlural),
  };
}

function cloneConjugationParticiple<S>(
  value: ConjugationParticiple<S>,
  baseClone: (base: S) => S,
): ConjugationParticiple<S> {
  return {
    maleSingular:
      value.maleSingular !== undefined
        ? baseClone(value.maleSingular)
        : undefined,
    femaleSingular:
      value.femaleSingular !== undefined
        ? baseClone(value.femaleSingular)
        : undefined,
    malePlural:
      value.malePlural !== undefined ? baseClone(value.malePlural) : undefined,
    femalePlural:
      value.femalePlural !== undefined
        ? baseClone(value.femalePlural)
        : undefined,
  };
}

function cloneConjugationTime<S>(
  value: ConjugationTime<S>,
  baseClone: (base: S) => S,
): ConjugationTime<S> {
  return {
    eu: value.eu !== undefined ? baseClone(value.eu) : undefined,
    ele: value.ele !== undefined ? baseClone(value.ele) : undefined,
    nós: value.nós !== undefined ? baseClone(value.nós) : undefined,
    eles: value.eles !== undefined ? baseClone(value.eles) : undefined,
  };
}

function cloneConjugationImperative<S>(
  value: ConjugationImperative<S>,
  baseClone: (base: S) => S,
): ConjugationImperative<S> {
  return {
    ele: value.ele !== undefined ? baseClone(value.ele) : undefined,
    nós: value.nós !== undefined ? baseClone(value.nós) : undefined,
    eles: value.eles !== undefined ? baseClone(value.eles) : undefined,
  };
}

export function cloneConjugation<S>(
  value: Conjugation<S>,
  baseClone: (base: S) => S,
): Conjugation<S> {
  return {
    conjugationForm: value.conjugationForm,
    infinitivo:
      value.infinitivo !== undefined ? baseClone(value.infinitivo) : undefined,
    gerundio:
      value.gerundio !== undefined ? baseClone(value.gerundio) : undefined,
    participio:
      value.participio !== undefined
        ? cloneConjugationParticiple(value.participio, baseClone)
        : undefined,
    indicativoPresente:
      value.indicativoPresente !== undefined
        ? cloneConjugationTime(value.indicativoPresente, baseClone)
        : undefined,
    indicativoPreteritoImperfeito:
      value.indicativoPreteritoImperfeito !== undefined
        ? cloneConjugationTime(value.indicativoPreteritoImperfeito, baseClone)
        : undefined,
    indicativoPreteritoPerfeito:
      value.indicativoPreteritoPerfeito !== undefined
        ? cloneConjugationTime(value.indicativoPreteritoPerfeito, baseClone)
        : undefined,
    indicativoPreteritoMaisQuePerfeito:
      value.indicativoPreteritoMaisQuePerfeito !== undefined
        ? cloneConjugationTime(
            value.indicativoPreteritoMaisQuePerfeito,
            baseClone,
          )
        : undefined,
    futuroDePresente:
      value.futuroDePresente !== undefined
        ? cloneConjugationTime(value.futuroDePresente, baseClone)
        : undefined,
    futuroDePreterito:
      value.futuroDePreterito !== undefined
        ? cloneConjugationTime(value.futuroDePreterito, baseClone)
        : undefined,
    subjunctivoPresente:
      value.subjunctivoPresente !== undefined
        ? cloneConjugationTime(value.subjunctivoPresente, baseClone)
        : undefined,
    subjunctivoPreteritoImperfeito:
      value.subjunctivoPreteritoImperfeito !== undefined
        ? cloneConjugationTime(value.subjunctivoPreteritoImperfeito, baseClone)
        : undefined,
    subjunctivoFuturo:
      value.subjunctivoFuturo !== undefined
        ? cloneConjugationTime(value.subjunctivoFuturo, baseClone)
        : undefined,
    imperativoAfirmativo:
      value.imperativoAfirmativo !== undefined
        ? cloneConjugationImperative(value.imperativoAfirmativo, baseClone)
        : undefined,
    imperativoNegativo:
      value.imperativoNegativo !== undefined
        ? cloneConjugationImperative(value.imperativoNegativo, baseClone)
        : undefined,
    infinitivoPessoal:
      value.infinitivoPessoal !== undefined
        ? cloneConjugationTime(value.infinitivoPessoal, baseClone)
        : undefined,
  };
}

function cloneWordStructureVerb<S>(
  value: WordStructureVerb<S>,
  baseClone: (base: S) => S,
): WordStructureVerb<S> {
  return {
    type: value.type,
    conjugation: cloneConjugation(value.conjugation, baseClone),
  };
}

function clonePhraseStructure<S>(
  value: PhraseStructure<S>,
  baseClone: (base: S) => S,
): PhraseStructure<S> {
  switch (value.kind) {
    case 'fixed':
      return {
        kind: 'fixed',
        text: value.text,
        standard: baseClone(value.standard),
      };

    case 'verbal':
      return {
        kind: 'verbal',
        verbWordId: value.verbWordId,
        suffix: value.suffix,
        separator: value.separator,
        conjugation: cloneConjugation(value.conjugation, baseClone),
      };
  }

  throw new Error('Unreachable');
}

function cloneWordStructurePhrase<S>(
  value: WordStructurePhrase<S>,
  baseClone: (base: S) => S,
): WordStructurePhrase<S> {
  return {
    type: value.type,
    phrase: clonePhraseStructure(value.phrase, baseClone),
  };
}

export function cloneWordStructure<S>(
  value: WordStructure<S>,
  baseClone: (base: S) => S,
): WordStructure<S> {
  switch (value.type) {
    case 'noun':
      return cloneWordStructureNoun(value, baseClone);

    case 'verb':
      return cloneWordStructureVerb(value, baseClone);

    case 'phrase':
      return cloneWordStructurePhrase(value, baseClone);

    case 'preposition':
    case 'conjunction':
    case 'adverb':
    case 'interjection':
    case 'numeral':
    case 'simplePronoun':
    case 'invariantDeterminer':
      return cloneWordStructureSimple(value, baseClone);

    case 'adjective':
    case 'determiner':
    case 'fullPronoun':
      return cloneWordStructureStandardDeclination(value, baseClone);

    case 'pluralPronoun':
      return cloneWordStructurePluralPronoun(value, baseClone);

    case 'pluralDeterminer':
      return cloneWordStructurePluralDeterminer(value, baseClone);
  }

  throw new Error('Unreachable');
}
