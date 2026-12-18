import { useCallback, useEffect, useState } from 'react';
import createContextAndProvider from '.';

import { UsageState } from '../../shared/usage';
import makeIpcCall from '../helpers/ipcCall';
import { useSettingsContext } from './settings';

const useUsage = () => {
  const { settings } = useSettingsContext();
  const [usageState, setUsageState] = useState<UsageState>({ usages: {} });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (settings === undefined) {
      return undefined;
    }

    let cancelled = false;

    (async () => {
      setIsLoading(true);
      try {
        const loaded = await makeIpcCall('getUsageAnnotations');
        if (!cancelled) {
          setUsageState(loaded);
        }
      } catch (error) {
        if (!cancelled) {
          setUsageState({
            usages: {},
            error: error instanceof Error ? error.message : String(error),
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

  const saveUsage = useCallback(async (wordId: number, usage: string) => {
    const updated = await makeIpcCall('setUsageAnnotation', wordId, usage);
    setUsageState(updated);
  }, []);

  return {
    usages: usageState.usages,
    error: usageState.error,
    isLoading,
    dataDirectory: settings?.dataDirectory,
    saveUsage,
  };
};

const { useContext, Provider } = createContextAndProvider(useUsage);
export const useUsageContext = useContext;
export const UsageProvider = Provider;
