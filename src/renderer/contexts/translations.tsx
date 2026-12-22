import { useCallback, useEffect, useState } from 'react';
import createContextAndProvider from '.';

import {
  TranslationLanguage,
  TranslationOverridesState,
} from '../../shared/translations';
import makeIpcCall from '../helpers/ipcCall';
import { useSettingsContext } from './settings';

const emptyState = (): TranslationOverridesState => ({
  english: {},
  german: {},
  errors: {},
});

const useTranslations = () => {
  const { settings } = useSettingsContext();
  const [state, setState] = useState<TranslationOverridesState>(emptyState);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (settings === undefined) {
      return undefined;
    }

    let cancelled = false;

    (async () => {
      setIsLoading(true);
      try {
        const loaded = await makeIpcCall('getTranslationOverrides');
        if (!cancelled) {
          setState(loaded);
        }
      } catch (error) {
        if (!cancelled) {
          const message =
            error instanceof Error ? error.message : String(error);
          setState({
            english: {},
            german: {},
            errors: { english: message, german: message },
          });
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    })().catch(console.error);

    return () => {
      cancelled = true;
    };
  }, [settings]);

  const saveTranslation = useCallback(
    async (
      wordId: number,
      language: TranslationLanguage,
      translations: string[],
    ) => {
      const updated = await makeIpcCall(
        'setTranslationOverride',
        wordId,
        language,
        translations,
      );
      setState(updated);
    },
    [],
  );

  const resetTranslation = useCallback(
    async (wordId: number, language: TranslationLanguage) => {
      const updated = await makeIpcCall(
        'resetTranslationOverride',
        wordId,
        language,
      );
      setState(updated);
    },
    [],
  );

  return {
    english: state.english,
    german: state.german,
    errors: state.errors,
    isLoading,
    dataDirectory: settings?.dataDirectory,
    saveTranslation,
    resetTranslation,
  };
};

const { useContext, Provider } = createContextAndProvider(useTranslations);
export const useTranslationsContext = useContext;
export const TranslationsProvider = Provider;
