<?php

namespace AcyMailing\Controllers\Editor;

trait Language
{
    public function getEditorTranslations()
    {
        $keysFile = ACYM_MEDIA.'assets'.DS.'js'.DS.'blockEditor'.DS.'translation-keys.json';
        $keys = is_readable($keysFile) ? json_decode(file_get_contents($keysFile), true) : [];
        if (!is_array($keys)) {
            $keys = [];
        }

        $translations = [];
        foreach ($keys as $key) {
            $translations[$key] = acym_translation($key);
        }

        acym_sendAjaxResponse('success', $translations);
    }
}
