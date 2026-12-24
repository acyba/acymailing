const acym_helperImage = {
    // labels: {title, button} when the picker is not about an image (WordPress only, Joomla's picker has its own)
    openMediaManager(callbackSuccess, callbackCancel = null, labels = null) {
        if (ACYM_CMS === 'wordpress') {
            acym_heleperWordPressGlobal.openMediaManager(callbackSuccess, callbackCancel, labels);
        } else {
            acym_helperJoomlaGlobal.openMediaManager(callbackSuccess, callbackCancel, false);
        }
    }
};
