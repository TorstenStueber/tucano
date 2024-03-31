import { useCallback, useEffect, useState } from 'react';
import createContextAndProvider from '.';

import { DailyRanking } from '../../shared/unit';
import makeIpcCall from '../helpers/ipcCall';

const useRankings = () => {
  const [dailyRanking, setDailyRanking] = useState<DailyRanking | undefined>(
    undefined,
  );

  const reloadDailyRankings = useCallback(() => {
    (async () => {
      const newDailyRanking = await makeIpcCall('loadDailyRanking');
      setDailyRanking(newDailyRanking);
    })().catch(console.error);
  }, []);

  useEffect(() => {
    reloadDailyRankings();
  }, []);

  return {
    dailyRanking,
    reloadDailyRankings,
  };
};

const { useContext, Provider } = createContextAndProvider(useRankings);
export const useRankingsContext = useContext;
export const RankingsProvider = Provider;
