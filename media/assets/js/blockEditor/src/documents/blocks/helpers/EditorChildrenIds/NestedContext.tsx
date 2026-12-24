import React, { createContext, useContext } from 'react';

const NestedContext = createContext(false);

export function NestedProvider({ children }: { children: React.ReactNode }) {
  return <NestedContext.Provider value={true}>{children}</NestedContext.Provider>;
}

export function useIsNested() {
  return useContext(NestedContext);
}
