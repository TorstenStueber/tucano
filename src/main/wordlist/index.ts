import wordListJson from './dictionary/wordList.json';
import wordMetadataJson from './dictionary/wordMetadata.json';
import exampleSentencesJson from './dictionary/exampleSentences.json';
import {
  FormPronunciation,
  FormPronunciationNode,
  GeneratedPronunciation,
  Lemma,
  Pronunciation,
  WordVariant,
} from '../../shared/dictionary/lemma';
import {
  ContextualAlias,
  WordMetadata,
  WordUsageNote,
} from '../../shared/dictionary/metadata';

import {
  Conjugation,
  ConjugationImperative,
  ConjugationParticiple,
  ConjugationTime,
  NounDeclination,
  PhraseStructure,
  WordStructure,
  WordStructureNoun,
  WordStructurePhrase,
  WordStructurePluralDeterminer,
  WordStructurePluralPronoun,
  WordStructureSimple,
  WordStructureStandardDeclination,
  WordStructureVerb,
  cloneConjugation,
} from '../../shared/dictionary/wordStructure';
import { createSearchStructure } from './search';
import { ReverseIndexItem } from '../../shared/dictionary';
import { parseExampleSentences } from './exampleSentenceParser';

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

const validateNonEmptyString: Validator<string> = (value, debugString) => {
  const string = validateString(value, debugString);
  if (string.trim().length === 0) {
    throw new Error(`Expected non-empty string at ${debugString}`);
  }
  return string;
};

const validateNumber: Validator<number> = (value, debugString) => {
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    throw new Error(`Expected integer, got ${typeof value} at ${debugString}`);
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

const validateNonEmptyArray = <T>(
  elementValidator: Validator<T>,
): Validator<T[]> => {
  return (value, debugString) => {
    const array = validateArray(elementValidator)(value, debugString);
    if (array.length === 0) {
      throw new Error(`Expected non-empty array at ${debugString}`);
    }
    return array;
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
      type !== 'simplePronoun' &&
      type !== 'invariantDeterminer'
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

  if (type !== 'adjective' && type !== 'determiner' && type !== 'fullPronoun') {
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

const validateWordStructurePluralDeterminer: Validator<
  WordStructurePluralDeterminer<WordVariant>
> = (value, debugString) => {
  const type = getElement(value, 'type', debugString);
  const malePlural = getElement(value, 'malePlural', debugString);
  const femalePlural = getElement(value, 'femalePlural', debugString);

  if (type !== 'pluralDeterminer') {
    throw new Error(`Unexpected value at ${debugString}.type`);
  }

  return {
    type,
    malePlural: validateWord(malePlural, `${debugString}.malePlural`),
    femalePlural: validateWord(femalePlural, `${debugString}.femalePlural`),
  };
};

const validatePronunciation: Validator<Pronunciation> = (
  value,
  debugString,
) => {
  const ipa = validateString(
    getElement(value, 'ipa', debugString),
    `${debugString}.ipa`,
  );
  const region = validateString(
    getElement(value, 'region', debugString),
    `${debugString}.region`,
  );
  const source = validateString(
    getElement(value, 'source', debugString),
    `${debugString}.source`,
  );
  const sourceVersion = validateString(
    getElement(value, 'sourceVersion', debugString),
    `${debugString}.sourceVersion`,
  );
  const confidence = validateString(
    getElement(value, 'confidence', debugString),
    `${debugString}.confidence`,
  );
  const origin = validateString(
    getElement(value, 'origin', debugString),
    `${debugString}.origin`,
  );

  if (!ipa.startsWith('/') || !ipa.endsWith('/')) {
    throw new Error(`Invalid IPA at ${debugString}.ipa`);
  }
  if (region !== 'BR') {
    throw new Error(`Unexpected region at ${debugString}.region`);
  }
  if (source !== 'kaikki' && source !== 'tinyg2p' && source !== 'manual') {
    throw new Error(`Unexpected source at ${debugString}.source`);
  }
  if (confidence !== 'high' && confidence !== 'medium') {
    throw new Error(`Unexpected confidence at ${debugString}.confidence`);
  }
  if (origin !== 'machine' && origin !== 'manual') {
    throw new Error(`Unexpected origin at ${debugString}.origin`);
  }

  return {
    ipa,
    region,
    source,
    sourceVersion,
    confidence,
    origin,
  };
};

const validateGeneratedPronunciation: Validator<GeneratedPronunciation> = (
  value,
  debugString,
) => {
  const ipa = validateString(
    getElement(value, 'ipa', debugString),
    `${debugString}.ipa`,
  );
  const region = validateString(
    getElement(value, 'region', debugString),
    `${debugString}.region`,
  );
  const source = validateString(
    getElement(value, 'source', debugString),
    `${debugString}.source`,
  );
  const sourceVersion = validateString(
    getElement(value, 'sourceVersion', debugString),
    `${debugString}.sourceVersion`,
  );
  const confidence = validateString(
    getElement(value, 'confidence', debugString),
    `${debugString}.confidence`,
  );
  const origin = validateString(
    getElement(value, 'origin', debugString),
    `${debugString}.origin`,
  );

  if (!ipa.startsWith('/') || !ipa.endsWith('/')) {
    throw new Error(`Invalid generated IPA at ${debugString}.ipa`);
  }
  if (region !== 'BR') {
    throw new Error(`Unexpected region at ${debugString}.region`);
  }
  if (source !== 'kaikki' && source !== 'tinyg2p' && source !== 'manual') {
    throw new Error(`Unexpected source at ${debugString}.source`);
  }
  if (confidence !== 'high' && confidence !== 'medium') {
    throw new Error(`Unexpected confidence at ${debugString}.confidence`);
  }
  if (origin !== 'machine' && origin !== 'manual') {
    throw new Error(`Unexpected origin at ${debugString}.origin`);
  }

  return {
    ipa,
    region,
    source,
    sourceVersion,
    confidence,
    origin,
  };
};

const validateVariantPronunciation: Validator<Record<string, string>> = (
  value,
  debugString,
) => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(`Expected object at ${debugString}`);
  }

  const result: Record<string, string> = {};
  for (const [form, pronunciation] of Object.entries(value)) {
    if (form.trim().length === 0) {
      throw new Error(`Expected non-empty variant form at ${debugString}`);
    }
    if (typeof pronunciation !== 'string') {
      throw new Error(
        `Expected pronunciation string at ${debugString}.${form}`,
      );
    }
    if (
      pronunciation.length < 2 ||
      !pronunciation.startsWith('/') ||
      !pronunciation.endsWith('/')
    ) {
      throw new Error(`Invalid variant IPA at ${debugString}.${form}`);
    }
    result[form] = pronunciation;
  }

  return result;
};

const FORM_PRONUNCIATION_METADATA_KEYS = new Set([
  'conjugationForm',
  'gender',
  'number',
]);

const validateFormPronunciationNode: Validator<FormPronunciationNode> = (
  value,
  debugString,
) => {
  if (typeof value === 'string') {
    if (
      value.length < 2 ||
      !value.startsWith('/') ||
      !value.endsWith('/') ||
      value.slice(1, -1).trim().length === 0
    ) {
      throw new Error(`Invalid form IPA at ${debugString}`);
    }
    return value;
  }

  if (Array.isArray(value)) {
    if (value.length === 0) {
      throw new Error(`Empty form IPA array at ${debugString}`);
    }
    return value.map((element, index) =>
      validateFormPronunciationNode(element, `${debugString}[${index}]`),
    );
  }

  if (typeof value === 'object' && value !== null) {
    const result: { [key: string]: FormPronunciationNode } = {};
    for (const [key, child] of Object.entries(value)) {
      if (FORM_PRONUNCIATION_METADATA_KEYS.has(key)) {
        throw new Error(`Unexpected metadata field ${key} at ${debugString}`);
      }
      result[key] = validateFormPronunciationNode(
        child,
        `${debugString}.${key}`,
      );
    }
    if (Object.keys(result).length === 0) {
      throw new Error(`Empty form IPA object at ${debugString}`);
    }
    return result;
  }

  throw new Error(
    `Expected form IPA string, array, or object at ${debugString}`,
  );
};

const validateFormPronunciation: Validator<FormPronunciation> = (
  value,
  debugString,
) => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(`Expected object at ${debugString}`);
  }

  return validateFormPronunciationNode(value, debugString) as FormPronunciation;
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

const validatePhraseStructure = (
  word: string,
): Validator<PhraseStructure<WordVariant>> => {
  return (value, debugString) => {
    const kind = validateString(
      getElement(value, 'kind', debugString),
      `${debugString}.kind`,
    );

    if (kind === 'fixed') {
      return {
        kind,
        text: validateNonEmptyString(
          getElement(value, 'text', debugString),
          `${debugString}.text`,
        ),
        standard: word,
      };
    }

    if (kind === 'verbal') {
      return {
        kind,
        verbWordId: validateNumber(
          getElement(value, 'verbWordId', debugString),
          `${debugString}.verbWordId`,
        ),
        suffix: validateNonEmptyString(
          getElement(value, 'suffix', debugString),
          `${debugString}.suffix`,
        ),
        separator: validateString(
          getElement(value, 'separator', debugString),
          `${debugString}.separator`,
        ),
        conjugation: { conjugationForm: '' },
      };
    }

    throw new Error(`Unexpected value at ${debugString}.kind`);
  };
};

const validateWordStructurePhrase = (
  word: string,
): Validator<WordStructurePhrase<WordVariant>> => {
  return (value, debugString) => {
    const type = getElement(value, 'type', debugString);
    if (type !== 'phrase') {
      throw new Error(`Unexpected value at ${debugString}.type`);
    }

    return {
      type,
      phrase: validatePhraseStructure(word)(
        getElement(value, 'phrase', debugString),
        `${debugString}.phrase`,
      ),
    };
  };
};

const validateContextualAlias: Validator<ContextualAlias> = (
  value,
  debugString,
) => {
  return {
    form: validateNonEmptyString(
      getElement(value, 'form', debugString),
      `${debugString}.form`,
    ),
    condition: validateNonEmptyString(
      getElement(value, 'condition', debugString),
      `${debugString}.condition`,
    ),
  };
};

const validateWordUsageNote: Validator<WordUsageNote> = (
  value,
  debugString,
) => {
  return {
    usage: validateNonEmptyString(
      getElement(value, 'usage', debugString),
      `${debugString}.usage`,
    ),
    en: validateNonEmptyString(
      getElement(value, 'en', debugString),
      `${debugString}.en`,
    ),
    de: validateNonEmptyString(
      getElement(value, 'de', debugString),
      `${debugString}.de`,
    ),
  };
};

const validateWordMetadataEntry: Validator<WordMetadata> = (
  value,
  debugString,
) => {
  const wordId = validateNumber(
    getElement(value, 'wordId', debugString),
    `${debugString}.wordId`,
  );
  if (wordId < 1) {
    throw new Error(`Invalid wordId at ${debugString}.wordId`);
  }

  const metadata: WordMetadata = { wordId };

  const aliases = getElement(value, 'aliases', debugString);
  if (aliases !== undefined) {
    metadata.aliases = validateArray(validateNonEmptyString)(
      aliases,
      `${debugString}.aliases`,
    );
  }

  const searchAliases = getElement(value, 'searchAliases', debugString);
  if (searchAliases !== undefined) {
    metadata.searchAliases = validateArray(validateNonEmptyString)(
      searchAliases,
      `${debugString}.searchAliases`,
    );
  }

  const contextualAliases = getElement(value, 'contextualAliases', debugString);
  if (contextualAliases !== undefined) {
    metadata.contextualAliases = validateArray(validateContextualAlias)(
      contextualAliases,
      `${debugString}.contextualAliases`,
    );
  }

  const otherReadingIds = getElement(value, 'otherReadingIds', debugString);
  if (otherReadingIds !== undefined) {
    metadata.otherReadingIds = validateArray(validateNumber)(
      otherReadingIds,
      `${debugString}.otherReadingIds`,
    );
  }

  const usageReferenceIds = getElement(value, 'usageReferenceIds', debugString);
  if (usageReferenceIds !== undefined) {
    metadata.usageReferenceIds = validateArray(validateNumber)(
      usageReferenceIds,
      `${debugString}.usageReferenceIds`,
    );
  }

  const usageNotes = getElement(value, 'usageNotes', debugString);
  if (usageNotes !== undefined) {
    metadata.usageNotes = validateArray(validateWordUsageNote)(
      usageNotes,
      `${debugString}.usageNotes`,
    );
  }

  const guidance = getElement(value, 'guidance', debugString);
  if (guidance !== undefined) {
    metadata.guidance = validateString(guidance, `${debugString}.guidance`);
  }

  return metadata;
};

const validateLemma: Validator<Lemma> = (value, debugString) => {
  const word = validateNonEmptyString(
    getElement(value, 'word', debugString),
    `${debugString}.word`,
  );

  const wordId = getElement(value, 'wordId', debugString);
  const german = getElement(value, 'german', debugString);
  const english = getElement(value, 'english', debugString);
  const pronunciation = getElement(value, 'pronunciation', debugString);
  const generatedPronunciation = getElement(
    value,
    'generatedPronunciation',
    debugString,
  );
  const formPronunciation = getElement(value, 'formPronunciation', debugString);
  const variantPronunciation = getElement(
    value,
    'variantPronunciation',
    debugString,
  );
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
    case 'invariantDeterminer':
      wordStructure = validateWordStructureSimple(word)(value, debugString);
      break;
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
    case 'pluralDeterminer':
      wordStructure = validateWordStructurePluralDeterminer(value, debugString);
      break;
    case 'phrase':
      wordStructure = validateWordStructurePhrase(word)(value, debugString);
      break;
    default:
      throw new Error(`Unexpected value at ${debugString}.type`);
  }

  if (pronunciation !== undefined && generatedPronunciation !== undefined) {
    throw new Error(
      `Expected only one headword pronunciation source at ${debugString}`,
    );
  }

  return {
    word,
    wordId: validateNumber(wordId, `${debugString}.wordId`),
    german: validateNonEmptyArray(validateString)(
      german,
      `${debugString}.german`,
    ),
    english: validateNonEmptyArray(validateString)(
      english,
      `${debugString}.english`,
    ),
    pronunciation: validateOptional(validatePronunciation)(
      pronunciation,
      `${debugString}.pronunciation`,
    ),
    generatedPronunciation: validateOptional(validateGeneratedPronunciation)(
      generatedPronunciation,
      `${debugString}.generatedPronunciation`,
    ),
    formPronunciation: validateOptional(validateFormPronunciation)(
      formPronunciation,
      `${debugString}.formPronunciation`,
    ),
    variantPronunciation: validateOptional(validateVariantPronunciation)(
      variantPronunciation,
      `${debugString}.variantPronunciation`,
    ),
    ...wordStructure,
  };
};

function validateWordIds(words: Lemma[]): void {
  words.forEach((word, index) => {
    const expectedWordId = index + 1;
    if (word.wordId !== expectedWordId) {
      throw new Error(
        `Expected word id ${expectedWordId} at word list index ${index}, got ${word.wordId}`,
      );
    }
  });
}

function attachMetadata(words: Lemma[], metadataList: WordMetadata[]): void {
  const wordIds = new Set(words.map((word) => word.wordId));
  const metadataById = new Map<number, WordMetadata>();
  for (const metadata of metadataList) {
    if (!wordIds.has(metadata.wordId)) {
      throw new Error(
        `Word metadata references missing word ${metadata.wordId}`,
      );
    }
    if (metadataById.has(metadata.wordId)) {
      throw new Error(`Duplicate word metadata for word ${metadata.wordId}`);
    }
    metadataById.set(metadata.wordId, metadata);

    for (const reference of metadata.otherReadingIds ?? []) {
      if (!wordIds.has(reference)) {
        throw new Error(
          `Word metadata ${metadata.wordId} references missing other reading ${reference}`,
        );
      }
    }
    for (const reference of metadata.usageReferenceIds ?? []) {
      if (!wordIds.has(reference)) {
        throw new Error(
          `Word metadata ${metadata.wordId} references missing usage word ${reference}`,
        );
      }
    }
  }

  words.forEach((word) => {
    word.metadata = metadataById.get(word.wordId);
  });
}

function resolvePhraseReferences(words: Lemma[]): void {
  const wordsById = new Map(words.map((word) => [word.wordId, word]));

  for (const word of words) {
    if (word.type === 'phrase' && word.phrase.kind === 'verbal') {
      const verb = wordsById.get(word.phrase.verbWordId);
      if (verb === undefined) {
        throw new Error(
          `Phrase ${word.wordId} references missing verb ${word.phrase.verbWordId}`,
        );
      }
      if (verb.type !== 'verb') {
        throw new Error(
          `Phrase ${word.wordId} references non-verb word ${word.phrase.verbWordId}`,
        );
      }

      const { separator, suffix } = word.phrase;
      word.phrase.conjugation = cloneConjugation(verb.conjugation, (form) =>
        typeof form === 'string'
          ? `${form}${separator}${suffix}`
          : form.map((variant) => `${variant}${separator}${suffix}`),
      );
    }
  }
}

interface WordListLoadResult {
  wordList: Lemma[];
  index: ReverseIndexItem[];
  error?: string;
}

// eslint-disable-next-line @typescript-eslint/require-await
async function initializeWordList(): Promise<WordListLoadResult> {
  const wordList: unknown = wordListJson;
  const wordMetadata: unknown = wordMetadataJson;

  try {
    const validatedWordList = validateArray(validateLemma)(
      wordList,
      'wordList',
    );
    validateWordIds(validatedWordList);

    const validatedMetadata = validateArray(validateWordMetadataEntry)(
      wordMetadata,
      'wordMetadata',
    );
    attachMetadata(validatedWordList, validatedMetadata);
    resolvePhraseReferences(validatedWordList);

    try {
      const examples = parseExampleSentences(
        exampleSentencesJson,
        validatedWordList.length,
      );

      for (const word of validatedWordList) {
        const sentences = examples.get(word.wordId);
        if (sentences !== undefined) {
          word.examples = sentences;
        }
      }
    } catch (error) {
      console.error('Error while validating example sentences', error);
    }

    const index = createSearchStructure(validatedWordList);

    return { wordList: validatedWordList, index };
  } catch (error) {
    console.error('Error while validating word list', error);
    return {
      wordList: [],
      index: [],
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

const wordListAndIndexPromise = initializeWordList();

export async function getWordList(): Promise<Lemma[]> {
  const wordListAndIndex = await wordListAndIndexPromise;
  return wordListAndIndex.wordList;
}

export async function getIndex(): Promise<ReverseIndexItem[]> {
  const wordListAndIndex = await wordListAndIndexPromise;
  return wordListAndIndex.index;
}

export async function getWordListLoadError(): Promise<string | undefined> {
  const wordListAndIndex = await wordListAndIndexPromise;
  return wordListAndIndex.error;
}
