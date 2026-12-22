import {
  TranslationLanguage,
  TranslationOverrides,
  TranslationOverridesState,
} from '../shared/translations';

let state: TranslationOverridesState = {
  english: {},
  german: {},
  errors: {},
};

function cloneOverrides(overrides: TranslationOverrides): TranslationOverrides {
  return Object.fromEntries(
    Object.entries(overrides).map(([wordId, lines]) => [
      Number(wordId),
      [...lines],
    ]),
  );
}

export function replaceTranslationOverridesState(
  nextState: TranslationOverridesState,
): void {
  state = nextState;
}

export function setTranslationOverrides(
  language: TranslationLanguage,
  overrides: TranslationOverrides,
): void {
  state = { ...state, [language]: overrides };
}

export function getTranslationOverridesState(): TranslationOverridesState {
  return {
    english: cloneOverrides(state.english),
    german: cloneOverrides(state.german),
    errors: { ...state.errors },
  };
}

export function getTranslationOverrides(
  language: TranslationLanguage,
): TranslationOverrides {
  return cloneOverrides(state[language]);
}

export function getTranslationOverridesError(
  language: TranslationLanguage,
): string | undefined {
  return state.errors[language];
}

export function getTranslationOverride(
  wordId: number,
  language: TranslationLanguage,
): string[] | undefined {
  const override = state[language][wordId];
  return override === undefined ? undefined : [...override];
}
