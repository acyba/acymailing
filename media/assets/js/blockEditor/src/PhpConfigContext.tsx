import React, {createContext, useContext} from 'react';
import { PluginIntegration } from './services/dynamicService';

export type PhpConfig = {
    ajax: string;
    mailId: number;
    ctrl: string;
    mediaUrl: string;
    testEmail: string;
    plugins: PluginIntegration[];
    // Admin with the save_thumbnail option: templates get a captured thumbnail on save
    saveThumbnail?: boolean;
    // Same rule as WYSID's "Save as template" button (top_toolbar.php)
    canSaveAsTemplate?: boolean;
    // session.gc_maxlifetime in seconds, the editor warns one minute before it ends
    sessionLifetime?: number;
    // Configuration social_icons (network => icon URL), imported from the configuration page and shared with WYSID
    socialIcons?: Record<string, string>;
    // Configuration social_names (network => name typed on the configuration page), for an icon replaced by another network's
    socialNames?: Record<string, string>;
    // Configuration giphy_key / unsplash_key, given to the page like WYSID's ACYM_GIPHY_KEY: no AJAX task returns options
    giphyKey?: string;
    unsplashKey?: string;
};

// On the Joomla front end, front/acym.php only routes to the Front<ctrl> controllers, a back-end name lands on the
// homepage. Same rule as WYSID's acym_helper.ctrlMails / ctrlDynamics (helper.js).
export const serverCtrl = (config: Pick<PhpConfig, 'ctrl'>, ctrl: string): string => (config.ctrl.startsWith('front') ? `front${ctrl}` : ctrl);

const PhpConfigContext = createContext<PhpConfig | null>(null);

export const usePhpConfig = () => {
    const context = useContext(PhpConfigContext);
    if (!context) {
        throw new Error('usePhpConfig must be used within PhpConfigProvider');
    }
    return context;
};

// For components that also render outside the app tree. `renderToStaticMarkup` runs a detached
// `react-dom/server` pass, so context from the calling component does NOT flow into it: a reader
// block that throws on a missing provider takes the whole export — and therefore the save — down.
export const usePhpConfigOptional = (): PhpConfig | null => useContext(PhpConfigContext);

export const PhpConfigProvider: React.FC<{ config: PhpConfig; children: React.ReactNode }> = ({config, children}) => {
    return <PhpConfigContext.Provider value={config}>{children}</PhpConfigContext.Provider>;
};
