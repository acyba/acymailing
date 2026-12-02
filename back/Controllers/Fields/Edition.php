<?php

namespace AcyMailing\Controllers\Fields;

use AcyMailing\Classes\FieldClass;
use AcyMailing\Helpers\SecurityHelper;
use AcyMailing\Types\OperatorType;

trait Edition
{
    public function edit(): void
    {
        acym_setVar('layout', 'edit');
        $fieldId = acym_getVar('int', 'fieldId');
        $fieldClass = new FieldClass();
        $languageFieldId = $fieldClass->getLanguageFieldId();

        if (empty($fieldId)) {
            $field = new \stdClass();
            $field->id = 0;
            $field->name = '';
            $field->active = 1;
            $field->core = 0;
            $field->type = 'text';
            $field->value = '';
            $field->option = '';
            $field->default_value = '';
            $field->required = 0;
            $field->backend_edition = 1;
            $field->backend_listing = 0;
            $field->frontend_edition = 1;
            $field->frontend_listing = 0;
            $field->fieldDB = new \stdClass();
        } else {
            $field = $fieldClass->getOneById($fieldId);
            $field->option = empty($field->option) ? new \stdClass() : json_decode($field->option);
            $field->value = empty($field->value) ? [] : json_decode($field->value);
            $field->fieldDB = empty($field->option->fieldDB) ? new \stdClass() : json_decode($field->option->fieldDB);
            if (!in_array($fieldId, [1, 2, $languageFieldId]) && !empty($field->fieldDB->table)) {
                $databaseExists = acym_loadResult('SELECT SCHEMA_NAME FROM INFORMATION_SCHEMA.SCHEMATA WHERE SCHEMA_NAME = '.acym_escapeDB($field->fieldDB->database));
                if (!empty($databaseExists)) {
                    $tables = acym_loadResultArray('SHOW TABLES FROM `'.acym_secureDBColumn($field->fieldDB->database).'`');
                    $field->fieldDB->tables = [];
                    foreach ($tables as $one) {
                        $field->fieldDB->tables[$one] = $one;
                    }
                    if (empty($field->fieldDB->table)) {
                        $columns = [];
                    } else {
                        $tables = acym_loadResultArray(
                            'SELECT table_name 
                            FROM information_schema.tables 
                            WHERE table_schema = '.acym_escapeDB($field->fieldDB->database)
                        );
                        if (in_array($field->fieldDB->table, $tables)) {
                            $columns = acym_loadResultArray(
                                'SHOW COLUMNS FROM `'.acym_secureDBColumn($field->fieldDB->table).'` FROM `'.acym_secureDBColumn($field->fieldDB->database).'`'
                            );
                        } else {
                            $columns = [];
                        }
                    }
                    $field->fieldDB->columns = [];
                    foreach ($columns as $one) {
                        $field->fieldDB->columns[$one] = $one;
                    }
                    array_unshift($field->fieldDB->columns, acym_translation('ACYM_CHOOSE_COLUMN'));
                }
            }
        }

        if (!empty($fieldId)) {
            $this->breadcrumb[acym_translation($field->name)] = acym_completeLink('fields&task=edit&fieldId='.$fieldId);
        } else {
            $this->breadcrumb[acym_translation('ACYM_NEW_CUSTOM_FIELD')] = acym_completeLink('fields&task=edit');
        }

        $allFields = $fieldClass->getAll();

        $allFieldsName = [];
        foreach ($allFields as $one) {
            $allFieldsName[$one->id] = $one->name;
        }

        $data = [
            'field' => $field,
            'database' => acym_getDatabases(),
            'allFields' => $allFieldsName,
            'operatorType' => new OperatorType(),
            'languageFieldId' => $languageFieldId,
        ];

        $data['fieldType'] = [
            'text' => acym_translation('ACYM_TEXT'),
            'textarea' => acym_translation('ACYM_TEXTAREA'),
            'radio' => acym_translation('ACYM_RADIO'),
            'checkbox' => acym_translation('ACYM_CHECKBOX'),
            'single_dropdown' => acym_translation('ACYM_SINGLE_DROPDOWN'),
            'multiple_dropdown' => acym_translation('ACYM_MULTIPLE_DROPDOWN'),
            'date' => acym_translation('ACYM_DATE'),
            'file' => acym_translation('ACYM_FILE'),
            'phone' => acym_translation('ACYM_PHONE'),
            'custom_text' => acym_translation('ACYM_CUSTOM_TEXT'),
            'language' => acym_translation('ACYM_LANGUAGE'),
        ];

        $this->prepareMultilingualOption($data);

        parent::display($data);
    }

    public function ajaxGetTables(): void
    {
        acym_checkToken();
        $this->blockDatabaseFieldAjax();

        $database = acym_getVar('string', 'database');
        $allTables = acym_loadResultArray('SHOW TABLES FROM `'.acym_secureDBColumn($database).'`');

        acym_sendAjaxResponse('', ['tables' => $allTables]);
    }

    public function ajaxGetColumns(): void
    {
        acym_checkToken();
        $this->blockDatabaseFieldAjax();

        $table = acym_getVar('string', 'table');
        $database = acym_getVar('string', 'database');

        $columns = acym_loadResultArray('SHOW COLUMNS FROM `'.acym_secureDBColumn($table).'` FROM `'.acym_secureDBColumn($database).'`');
        array_unshift($columns, 'ACYM_CHOOSE_COLUMN');

        acym_sendAjaxResponse('', ['columns' => $columns]);
    }

    private function blockDatabaseFieldAjax(): void
    {
        if (!acym_hasAdminPermissions()) {
            acym_sendAjaxResponse(acym_translation('ACYM_ACCESS_DENIED'), [], false);
        }
    }

    public function apply(): void
    {
        $this->saveField();
        $this->edit();
    }

    public function save(): void
    {
        $this->saveField();
        $this->listing();
    }

    protected function saveField(): void
    {
        acym_checkToken();

        $fieldClass = new FieldClass();
        $newField = $this->setFieldToSave();
        $fieldId = empty($newField->name) ? null : $fieldClass->save($newField);
        if (!empty($fieldId)) {
            acym_setVar('fieldId', $fieldId);
            acym_enqueueMessage(acym_translation('ACYM_SUCCESSFULLY_SAVED'));
        } else {
            acym_enqueueMessage(acym_translation('ACYM_ERROR_SAVING'), 'error');
        }
    }

    private function setFieldToSave(): object
    {
        $fieldClass = new FieldClass();
        $languageFieldId = $fieldClass->getLanguageFieldId();
        $field = acym_getVar('array', 'field');
        // The custom text is HTML by design, the input filter would strip it on WordPress. It is filtered below for non admin users
        $rawField = acym_getVar('array', 'field', [], 'REQUEST', ACYM_ALLOWRAW);
        if (isset($rawField['option']['custom_text'])) {
            $field['option']['custom_text'] = $rawField['option']['custom_text'];
        }
        $fieldId = acym_getVar('int', 'fieldId');
        if (acym_hasAdminPermissions()) {
            $fieldDB = json_encode(acym_getVar('array', 'fieldDB'));
        } else {
            $currentField = empty($fieldId) ? null : $fieldClass->getOneById($fieldId);
            $currentOption = empty($currentField->option) ? null : json_decode($currentField->option);
            $fieldDB = $currentOption->fieldDB ?? '{}';
        }
        if (in_array($fieldId, [2, $languageFieldId])) {
            $field['required'] = 1;
        }

        $newField = new \stdClass();
        if (empty($field['name'])) {
            return $newField;
        }

        if (in_array($fieldId, [1, 2])) {
            $field['type'] = 'text';
        } elseif ($fieldId == $languageFieldId) {
            $field['type'] = 'language';
        }

        $i = 0;
        $value = [];
        $fieldValues = empty($field['value']) ? [] : $field['value'];
        if (!empty($fieldValues['value'])) {
            foreach ($fieldValues['value'] as $one) {
                if (empty($one) && $one != '0' && ($i != 0 || !in_array($field['type'], ['single_dropdown', 'multiple_dropdown']))) {
                    $i++;
                    continue;
                }

                $value[$i] = [
                    'value' => $one,
                    'title' => $fieldValues['title'][$i],
                    'disabled' => $fieldValues['disabled'][$i],
                ];
                $i++;
            }
        }

        $allowedNameTags = [
            'i' => [],
            'b' => [],
            'strong' => [],
        ];
        $field['name'] = acym_escapeHtmlWithAllowedTags($field['name'], $allowedNameTags);

        if (!empty($field['translation']) && is_string($field['translation'])) {
            $translations = json_decode($field['translation'], true);
            if (is_array($translations)) {
                foreach ($translations as $languageCode => $translation) {
                    if (is_array($translation) && isset($translation['name'])) {
                        $translations[$languageCode]['name'] = acym_escapeHtmlWithAllowedTags((string)$translation['name'], $allowedNameTags);
                    }
                }
                $field['translation'] = json_encode($translations);
            }
        }
        if ($field['type'] === 'custom_text' && isset($field['option']['custom_text']) && !acym_hasAdminPermissions()) {
            $field['option']['custom_text'] = acym_escapeHtmlWithAllowedTags((string)$field['option']['custom_text'], SecurityHelper::ALLOWED_HTML_CUSTOM_TEXT);
        }

        $field['namekey'] = empty($field['namekey']) ? $fieldClass->generateNamekey($field['name']) : $field['namekey'];
        $field['option']['format'] = $field['type'] === 'date' && empty($field['option']['format']) ? '%d%m%y' : strtolower($field['option']['format']);
        $field['option']['rows'] = ($field['type'] == 'textarea' && empty($field['option']['rows'])) ? '5' : $field['option']['rows'];
        $field['option']['columns'] = ($field['type'] == 'textarea' && empty($field['option']['columns'])) ? '30' : $field['option']['columns'];

        $field['value'] = json_encode($value);
        $field['option']['fieldDB'] = $fieldDB;
        if (!empty($field['option']['format'])) {
            $field['option']['format'] = preg_replace('/[^a-z\%]/', '', $field['option']['format']);
            $field['option']['format'] = preg_replace('/\%[^ymd]/', '', $field['option']['format']);
        }

        $newField->name = $field['name'];
        $newField->active = $field['active'];
        $newField->namekey = $field['namekey'];
        $newField->type = $field['type'];
        $newField->required = $field['required'];
        $newField->option = json_encode($field['option']);
        $newField->value = $field['value'];
        $newField->default_value = $field['default_value'];
        if (ACYM_CMS == 'joomla') {
            $newField->frontend_edition = $field['frontend_edition'];
            $newField->frontend_listing = $field['frontend_listing'];
        }
        $newField->backend_edition = $field['backend_edition'];
        $newField->backend_listing = $field['backend_listing'];

        if (empty($fieldId)) {
            $newField->ordering = $fieldClass->getOrdering() + 1;
        } else {
            $newField->id = $fieldId;
        }

        if (!empty($field['translation'])) {
            $newField->translation = $field['translation'];
        }

        return $newField;
    }
}
