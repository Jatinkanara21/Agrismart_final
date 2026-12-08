import { createContext, useContext } from 'react';

const RuntimeConfigContext = createContext<{ hasAuthBackend: boolean }>({
  hasAuthBackend: false,
});

export const RuntimeConfigProvider = RuntimeConfigContext.Provider;

export function useHasAuthBackend(): boolean {
  return useContext(RuntimeConfigContext).hasAuthBackend;
}
