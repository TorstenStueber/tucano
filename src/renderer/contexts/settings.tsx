import { useCallback, useEffect, useState } from 'react';
import createContextAndProvider from '.';

import { Settings } from '../../shared/settings';
import makeIpcCall from '../helpers/ipcCall';

const useSettings = () => {
  const [settings, setSettings] = useState<Settings | undefined>();

  useEffect(() => {
    (async () => {
      const loaded = await makeIpcCall('getSettings');
      setSettings(loaded);
    })().catch(console.error);
  }, []);

  const setDataDirectory = useCallback(async (dataDirectory: string) => {
    const updated = await makeIpcCall('setDataDirectory', dataDirectory);
    setSettings(updated);
    return updated;
  }, []);

  const chooseDataDirectory = useCallback(
    () => makeIpcCall('chooseDataDirectory'),
    [],
  );

  return {
    settings,
    setDataDirectory,
    chooseDataDirectory,
  };
};

const { useContext, Provider } = createContextAndProvider(useSettings);
export const useSettingsContext = useContext;
export const SettingsProvider = Provider;
