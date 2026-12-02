import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'gg.introSeen';

interface IntroState {
  loaded: boolean;
  seen: boolean;
  finish: () => void;
}

const Ctx = createContext<IntroState>({ loaded: true, seen: true, finish: () => {} });

/** İlk açılış tanıtımı bir kez gösterilir; durum cihazda saklanır. */
export function IntroProvider({ children }: { children: ReactNode }) {
  const [loaded, setLoaded] = useState(false);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => setSeen(v === '1'))
      .catch(() => setSeen(true))
      .finally(() => setLoaded(true));
  }, []);

  const value = useMemo<IntroState>(
    () => ({
      loaded,
      seen,
      finish: () => {
        setSeen(true);
        AsyncStorage.setItem(KEY, '1').catch(() => {});
      },
    }),
    [loaded, seen],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useIntro = () => useContext(Ctx);
