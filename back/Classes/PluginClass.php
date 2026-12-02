<?php

namespace AcyMailing\Classes;

use AcyMailing\Core\AcymClass;

class PluginClass extends AcymClass
{
    private array $plugins = [];

    public function __construct()
    {
        parent::__construct();

        $this->table = 'plugin';
        $this->pkey = 'id';
    }

    public function getPlugins(): array
    {
        global $acymPluginByFolderName;
        if (empty($acymPluginByFolderName)) {
            $acymPluginByFolderName = $this->getAll('folder_name');
        }

        $this->plugins = $acymPluginByFolderName;

        return $this->plugins;
    }

    public function getOnePluginByFolderName(string $folderName): ?object
    {
        $plugins = $this->getPlugins();

        return $plugins[$folderName] ?? null;
    }

    public function getNotUptoDatePlugins(): array
    {
        $result = acym_loadResult('SHOW TABLES LIKE "%_acym_plugin"');
        if (empty($result)) {
            return [];
        }

        return acym_loadResultArray('SELECT folder_name FROM #__acym_plugin WHERE uptodate = 0');
    }

    public function addIntegrationIfMissing(object $plugin): void
    {
        if (empty($plugin->pluginDescription->name)) {
            return;
        }

        $plugins = $this->getPlugins();
        $data = $plugins[$plugin->name] ?? null;

        // Prepare the missing entry in the db
        $newPlugin = new \stdClass();
        $newPlugin->title = $plugin->pluginDescription->name;
        $newPlugin->folder_name = $plugin->name;
        $newPlugin->version = '1.0';
        $newPlugin->active = 1;
        $newPlugin->category = $plugin->pluginDescription->category;
        $newPlugin->level = 'starter';
        $newPlugin->uptodate = 1;
        $newPlugin->description = $plugin->pluginDescription->description;
        $newPlugin->latest_version = '1.0';
        $newPlugin->type = 'PLUGIN';

        if (!empty($data)) {
            $newPlugin->id = $data->id;
            $newPlugin->settings = $data->settings;

            if ($data->type !== 'ADDON') {
                return;
            }

            // The integration has just been activated and the old addon was installed

            // Remove the old addon's files
            if (file_exists(ACYM_ADDONS_FOLDER_PATH.$plugin->name)) {
                acym_deleteFolder(ACYM_ADDONS_FOLDER_PATH.$plugin->name);
            }
        }

        $this->save($newPlugin);
    }

    public function enable(string $folderName): void
    {
        $plugin = $this->getOnePluginByFolderName($folderName);
        if (empty($plugin)) return;

        $plugin->active = 1;
        $this->save($plugin);
    }

    public function disable(string $folderName): void
    {
        $plugin = $this->getOnePluginByFolderName($folderName);
        if (empty($plugin)) return;

        $plugin->active = 0;
        $this->save($plugin);
    }

    public function deleteByFolderName(string $folderName): void
    {
        $plugin = $this->getOnePluginByFolderName($folderName);
        if (empty($plugin)) return;

        parent::delete([$plugin->id]);
    }

    public function updateAddon(string $addon, bool $ajax = true): ?int
    {
        $plugin = $this->getOnePluginByFolderName($addon);

        if (empty($plugin)) {
            return null;
        }

        $pluginClass = new PluginClass();
        if (!empty($pluginClass->downloadAddon($addon, $ajax))) {
            return null;
        }

        $pluginToSave = new \stdClass();
        $pluginToSave->id = $plugin->id;
        $pluginToSave->version = $plugin->latest_version;
        $pluginToSave->uptodate = 1;

        return (int)$this->save($pluginToSave);
    }

    public function downloadAddon(string $name, bool $ajax = true): ?string
    {
        //__START__joomla_
        if (!preg_match('#^[a-z0-9_-]+$#i', $name)) {
            return $this->handleError('ACYM_ADD_ON_NOT_FOUND', $ajax);
        }

        $response = acym_fileGetContent(ACYM_UPDATEME_API_URL.'public/download/addon?file_name='.urlencode($name).'&api_key='.urlencode($this->config->get('license_key')));

        if (empty($response)) {
            return $this->handleError('ACYM_ISSUE_WHILE_DOWNLOADING', $ajax);
        }

        if (strpos($response, 'error') !== false) {
            $result = json_decode($response, true);
            $error = $result['message'];
            if (!empty($this->errors[$error])) {
                $error = $this->errors[$error];
            }

            return $this->handleError($error, $ajax);
        }

        $tmpZipDownload = ACYM_ADDONS_FOLDER_PATH.$name.'.zip';
        if (!acym_writeFile($tmpZipDownload, $response)) {
            return $this->handleError('ACYM_ISSUE_WHILE_INSTALLING', $ajax);
        }

        if (!acym_extractArchive($tmpZipDownload, ACYM_ADDONS_FOLDER_PATH)) {
            return $this->handleError('ACYM_ISSUE_WHILE_INSTALLING', $ajax);
        }

        if (!acym_deleteFile($tmpZipDownload)) {
            return $this->handleError('ACYM_ERROR_FILE_DELETION', false);
        }

        //__END__joomla_

        return null;
    }

    private function handleError(string $error, bool $ajax): string
    {
        if ($ajax) {
            acym_sendAjaxResponse(acym_translation($error), [], false);
        }

        return acym_translation($error);
    }
}
