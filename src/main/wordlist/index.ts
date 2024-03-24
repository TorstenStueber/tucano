import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

import { Lemma, WordVariant } from '../../shared/dictionary/lemma';

import {
  Conjugation,
  ConjugationImperative,
  ConjugationParticiple,
  ConjugationTime,
  NounDeclination,
  WordStructure,
  WordStructureNoun,
  WordStructurePluralPronoun,
  WordStructureSimple,
  WordStructureStandardDeclination,
  WordStructureVerb,
} from '../../shared/dictionary/wordStructure';

type Validator<T> = (value: unknown, debugString: string) => T;

function getElement(value: unknown, key: string, debugString: string): unknown {
  if (typeof value !== 'object' || value === null) {
    throw new Error(
      `Expected object, got ${typeof value} at ${debugString}.${key}`,
    );
  }

  const element = value[key as keyof typeof value] as unknown;

  return element;
}

const validateUndefined: Validator<undefined> = (value, debugString) => {
  if (value !== undefined) {
    throw new Error(
      `Expected undefined, got ${typeof value} at ${debugString}`,
    );
  }
  return value;
};

const validateOptional = <T>(
  validateSome: Validator<T>,
): Validator<T | undefined> => {
  return (value, debugString) => {
    if (value === undefined) {
      return value;
    }

    return validateSome(value, debugString);
  };
};

const validateString: Validator<string> = (value, debugString) => {
  if (typeof value !== 'string') {
    throw new Error(`Expected string, got ${typeof value} at ${debugString}`);
  }
  return value;
};

const validateArray = <T>(elementValidator: Validator<T>): Validator<T[]> => {
  return (value, debugString) => {
    if (!Array.isArray(value)) {
      throw new Error(`Expected array, got ${typeof value} at ${debugString}`);
    }

    return value.map((element, index) =>
      elementValidator(element, `${debugString}[${index}]`),
    );
  };
};

const validateWord: Validator<WordVariant> = (value, debugString) => {
  if (Array.isArray(value)) {
    return validateArray<string>(validateString)(value, debugString);
  }
  return validateString(value, debugString);
};

const validateNounDeclination: Validator<NounDeclination<WordVariant>> = (
  value,
  debugString,
) => {
  const gender = getElement(value, 'gender', debugString);
  const number = getElement(value, 'number', debugString);

  const maleSingular = getElement(value, 'maleSingular', debugString);
  const femaleSingular = getElement(value, 'femaleSingular', debugString);
  const malePlural = getElement(value, 'malePlural', debugString);
  const femalePlural = getElement(value, 'femalePlural', debugString);

  const genderIsProper =
    gender === 'bigender' || gender === 'female' || gender === 'male';
  const numberIsProper =
    number === 'both' || number === 'onlySingular' || number === 'onlyPlural';

  if (!genderIsProper) {
    throw new Error(`Unexpect value at ${debugString}.gender`);
  }

  if (!numberIsProper) {
    throw new Error(`Unexpect value at ${debugString}.number`);
  }

  const requiresMale = gender === 'bigender' || gender === 'male';
  const requiresFemale = gender === 'bigender' || gender === 'female';
  const requiresSingular = number === 'both' || number === 'onlySingular';
  const requiresPlural = number === 'both' || number === 'onlyPlural';

  const result: NounDeclination<WordVariant> = {
    gender,
    number,
    maleSingular:
      requiresMale && requiresSingular
        ? validateWord(maleSingular, `${debugString}.maleSingular`)
        : validateUndefined(maleSingular, `${debugString}.maleSingular`),
    femaleSingular:
      requiresFemale && requiresSingular
        ? validateWord(femaleSingular, `${debugString}.femaleSingular`)
        : validateUndefined(femaleSingular, `${debugString}.femaleSingular`),
    malePlural:
      requiresMale && requiresPlural
        ? validateWord(malePlural, `${debugString}.malePlural`)
        : validateUndefined(malePlural, `${debugString}.malePlural`),
    femalePlural:
      requiresFemale && requiresPlural
        ? validateWord(femalePlural, `${debugString}.femalePlural`)
        : validateUndefined(femalePlural, `${debugString}.femalePlural`),
  };

  return result;
};

const validateWordStructureNoun: Validator<WordStructureNoun<WordVariant>> = (
  value,
  debugString,
) => {
  const type = getElement(value, 'type', debugString);
  const declination = getElement(value, 'declination', debugString);

  if (type !== 'noun') {
    throw new Error(`Expected 'type': 'noun" at ${debugString}`);
  }

  return {
    type,
    declination: validateNounDeclination(
      declination,
      `${debugString}.declination`,
    ),
  };
};

const validateWordStructureSimple = (
  standard: string,
): Validator<WordStructureSimple<WordVariant>> => {
  return (value, debugString) => {
    const type = getElement(value, 'type', debugString);

    if (
      type !== 'preposition' &&
      type !== 'conjunction' &&
      type !== 'adverb' &&
      type !== 'interjection' &&
      type !== 'numeral' &&
      type !== 'simplePronoun'
    ) {
      throw new Error(`Unexpected value at ${debugString}.type`);
    }

    return { type, standard };
  };
};

const validateWordStructureStandardDeclination: Validator<
  WordStructureStandardDeclination<WordVariant>
> = (value, debugString) => {
  const type = getElement(value, 'type', debugString);
  const maleSingular = getElement(value, 'maleSingular', debugString);
  const femaleSingular = getElement(value, 'femaleSingular', debugString);
  const malePlural = getElement(value, 'malePlural', debugString);
  const femalePlural = getElement(value, 'femalePlural', debugString);

  if (
    type !== 'article' &&
    type !== 'adjective' &&
    type !== 'determiner' &&
    type !== 'fullPronoun'
  ) {
    throw new Error(`Unexpected value at ${debugString}.type`);
  }

  return {
    type,
    maleSingular: validateWord(maleSingular, `${debugString}.maleSingular`),
    femaleSingular: validateWord(
      femaleSingular,
      `${debugString}.femaleSingular`,
    ),
    malePlural: validateWord(malePlural, `${debugString}.malePlural`),
    femalePlural: validateWord(femalePlural, `${debugString}.femalePlural`),
  };
};

const validateWordStructurePluralPronoun: Validator<
  WordStructurePluralPronoun<WordVariant>
> = (value, debugString) => {
  const type = getElement(value, 'type', debugString);

  const malePlural = getElement(value, 'malePlural', debugString);
  const femalePlural = getElement(value, 'femalePlural', debugString);

  if (type !== 'pluralPronoun') {
    throw new Error(`Unexpected value at ${debugString}.type`);
  }

  return {
    type,
    malePlural: validateWord(malePlural, `${debugString}.malePlural`),
    femalePlural: validateWord(femalePlural, `${debugString}.femalePlural`),
  };
};

const validateConjugationParticiple: Validator<
  ConjugationParticiple<WordVariant>
> = (value, debugString) => {
  const maleSingular = getElement(value, 'maleSingular', debugString);
  const femaleSingular = getElement(value, 'femaleSingular', debugString);
  const malePlural = getElement(value, 'malePlural', debugString);
  const femalePlural = getElement(value, 'femalePlural', debugString);

  return {
    maleSingular: validateOptional(validateWord)(
      maleSingular,
      `${debugString}.maleSingular`,
    ),
    femaleSingular: validateOptional(validateWord)(
      femaleSingular,
      `${debugString}.femaleSingular`,
    ),
    malePlural: validateOptional(validateWord)(
      malePlural,
      `${debugString}.malePlural`,
    ),
    femalePlural: validateOptional(validateWord)(
      femalePlural,
      `${debugString}.femalePlural`,
    ),
  };
};

const validateConjugationTime: Validator<ConjugationTime<WordVariant>> = (
  value,
  debugString,
) => {
  const eu = getElement(value, 'eu', debugString);
  const ele = getElement(value, 'ele', debugString);
  const nós = getElement(value, 'nós', debugString);
  const eles = getElement(value, 'eles', debugString);

  return {
    eu: validateOptional(validateWord)(eu, `${debugString}.eu`),
    ele: validateOptional(validateWord)(ele, `${debugString}.ele`),
    nós: validateOptional(validateWord)(nós, `${debugString}.nós`),
    eles: validateOptional(validateWord)(eles, `${debugString}.eles`),
  };
};

const validateConjugationImperative: Validator<
  ConjugationImperative<WordVariant>
> = (value, debugString) => {
  const ele = getElement(value, 'ele', debugString);
  const nós = getElement(value, 'nós', debugString);
  const eles = getElement(value, 'eles', debugString);

  return {
    ele: validateOptional(validateWord)(ele, `${debugString}.ele`),
    nós: validateOptional(validateWord)(nós, `${debugString}.nós`),
    eles: validateOptional(validateWord)(eles, `${debugString}.eles`),
  };
};

const validateConjugation: Validator<Conjugation<WordVariant>> = (
  value,
  debugString,
) => {
  const get = (key: string) => getElement(value, key, debugString);

  const conjugationForm = get('conjugationForm');
  const infinitivo = get('infinitivo');
  const gerundio = get('gerundio');
  const participio = get('participio');
  const indicativoPresente = get('indicativoPresente');
  const indicativoPreteritoImperfeito = get('indicativoPreteritoImperfeito');
  const indicativoPreteritoPerfeito = get('indicativoPreteritoPerfeito');
  const indicativoPreteritoMaisQuePerfeito = get(
    'indicativoPreteritoMaisQuePerfeito',
  );
  const futuroDePresente = get('futuroDePresente');
  const futuroDePreterito = get('futuroDePreterito');
  const subjunctivoPresente = get('subjunctivoPresente');
  const subjunctivoPreteritoImperfeito = get('subjunctivoPreteritoImperfeito');
  const subjunctivoFuturo = get('subjunctivoFuturo');
  const imperativoAfirmativo = get('imperativoAfirmativo');
  const imperativoNegativo = get('imperativoNegativo');
  const infinitivoPessoal = get('infinitivoPessoal');

  return {
    conjugationForm: validateString(
      conjugationForm,
      `${debugString}.conjugationForm`,
    ),
    infinitivo: validateOptional(validateWord)(
      infinitivo,
      `${debugString}.infinitivo`,
    ),
    gerundio: validateOptional(validateWord)(
      gerundio,
      `${debugString}.gerundio`,
    ),
    participio: validateOptional(validateConjugationParticiple)(
      participio,
      `${debugString}.participio`,
    ),
    indicativoPresente: validateOptional(validateConjugationTime)(
      indicativoPresente,
      `${debugString}.indicativoPresente`,
    ),
    indicativoPreteritoImperfeito: validateOptional(validateConjugationTime)(
      indicativoPreteritoImperfeito,
      `${debugString}.indicativoPreteritoImperfeito`,
    ),
    indicativoPreteritoPerfeito: validateOptional(validateConjugationTime)(
      indicativoPreteritoPerfeito,
      `${debugString}.indicativoPreteritoPerfeito`,
    ),
    indicativoPreteritoMaisQuePerfeito: validateOptional(
      validateConjugationTime,
    )(
      indicativoPreteritoMaisQuePerfeito,
      `${debugString}.indicativoPreteritoMaisQuePerfeito`,
    ),
    futuroDePresente: validateOptional(validateConjugationTime)(
      futuroDePresente,
      `${debugString}.futuroDePresente`,
    ),
    futuroDePreterito: validateOptional(validateConjugationTime)(
      futuroDePreterito,
      `${debugString}.futuroDePreterito`,
    ),
    subjunctivoPresente: validateOptional(validateConjugationTime)(
      subjunctivoPresente,
      `${debugString}.subjunctivoPresente`,
    ),
    subjunctivoPreteritoImperfeito: validateOptional(validateConjugationTime)(
      subjunctivoPreteritoImperfeito,
      `${debugString}.subjunctivoPreteritoImperfeito`,
    ),
    subjunctivoFuturo: validateOptional(validateConjugationTime)(
      subjunctivoFuturo,
      `${debugString}.subjunctivoFuturo`,
    ),
    imperativoAfirmativo: validateOptional(validateConjugationImperative)(
      imperativoAfirmativo,
      `${debugString}.imperativoAfirmativo`,
    ),
    imperativoNegativo: validateOptional(validateConjugationImperative)(
      imperativoNegativo,
      `${debugString}.imperativoNegativo`,
    ),
    infinitivoPessoal: validateOptional(validateConjugationTime)(
      infinitivoPessoal,
      `${debugString}.infinitivoPessoal`,
    ),
  };
};

const validateStructureVerb: Validator<WordStructureVerb<WordVariant>> = (
  value,
  debugString,
) => {
  const type = getElement(value, 'type', debugString);
  const conjugation = getElement(value, 'conjugation', debugString);

  if (type !== 'verb') {
    throw new Error(`Unexpected value at ${debugString}.type`);
  }

  return {
    type,
    conjugation: validateConjugation(conjugation, `${debugString}.conjugation`),
  };
};

const validateLemma: Validator<Lemma> = (value, debugString) => {
  const word = validateString(
    getElement(value, 'word', debugString),
    `${debugString}.word`,
  );

  const wordId = getElement(value, 'wordId', debugString);
  const usage = getElement(value, 'usage', debugString);
  const german = getElement(value, 'german', debugString);
  const english = getElement(value, 'english', debugString);
  const type = getElement(value, 'type', debugString);

  let wordStructure: WordStructure<WordVariant>;
  const validType = validateString(type, `${debugString}.type`);

  switch (validType) {
    case 'noun':
      wordStructure = validateWordStructureNoun(value, debugString);
      break;
    case 'verb':
      wordStructure = validateStructureVerb(value, debugString);
      break;
    case 'preposition':
    case 'conjunction':
    case 'adverb':
    case 'interjection':
    case 'numeral':
    case 'simplePronoun':
      wordStructure = validateWordStructureSimple(word)(value, debugString);
      break;
    case 'article':
    case 'adjective':
    case 'determiner':
    case 'fullPronoun':
      wordStructure = validateWordStructureStandardDeclination(
        value,
        debugString,
      );
      break;
    case 'pluralPronoun':
      wordStructure = validateWordStructurePluralPronoun(value, debugString);
      break;
    default:
      throw new Error(`Unexpected value at ${debugString}.type`);
  }

  return {
    word,
    wordId: validateString(wordId, `${debugString}.wordId`),
    usage: validateOptional(validateString)(usage, `${debugString}.usage`),
    german: validateArray(validateString)(german, `${debugString}.german`),
    english: validateArray(validateString)(english, `${debugString}.english`),
    ...wordStructure,
  };
};

async function initializeWordList() {
  const json = await readFile(join(__dirname, 'wordlist.json'), 'utf-8');
  const wordList: unknown = JSON.parse(json);

  try {
    const validatedWordList = validateArray(validateLemma)(
      wordList,
      'wordList',
    );

    const hashes: Record<string, string> = {};
    validatedWordList.forEach((word) => {
      hashes[word.wordId] = createHash('sha256')
        .update(word.wordId)
        .digest()
        .toString('hex');
    });

    validatedWordList.sort((a, b) =>
      hashes[a.wordId] < hashes[b.wordId] ? -1 : 1,
    );

    return validatedWordList;
  } catch (error) {
    console.error('Error while validating word list', error);
    return [];
  }
}

const wordListPromise = initializeWordList();

export default function getWordList(): Promise<Lemma[]> {
  return wordListPromise;
}
