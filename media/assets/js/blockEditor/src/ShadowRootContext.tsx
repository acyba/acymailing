import React, {createContext, useContext} from 'react';

const ShadowRootContext = createContext<HTMLElement | null>(null);

export const useShadowRoot = () => {
    return useContext(ShadowRootContext);
};

export const ShadowRootProvider: React.FC<{ containerElement: HTMLElement; children: React.ReactNode }> = ({containerElement, children}) => {
    return <ShadowRootContext.Provider value={containerElement}>{children}</ShadowRootContext.Provider>;
};