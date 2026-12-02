<?php

use AcyMailing\Core\AcymPlugin;
use AcyMailing\Classes\FieldClass;
use AcyMailing\Helpers\EncodingHelper;
use AcyMailing\Helpers\ExportHelper;

class plgAcymAutomationexport extends AcymPlugin
{
    public function __construct()
    {
        parent::__construct();
        $this->cms = 'Joomla';
        $this->addonDefinition = [
            'name' => 'Export in automations',
            'description' => '- Export the filtered users in the automations',
            'documentation' => 'https://docs.acymailing.com/addons/all-cms-add-ons/automation-export-action',
            'category' => 'User management',
            'level' => 'enterprise',
        ];
    }

    protected function initAutomationActions(): void
    {
        $this->automationActions['export'] = acym_translation('ACYM_EXPORT_SUBSCRIBERS');
    }

    public function displayActionOptions_export(): void
    {
        $fields = acym_getColumns('user');
        $fieldClass = new FieldClass();
        $customFields = $fieldClass->getAll();
        $fields = array_merge($fields, $customFields);

        $defaultFields = explode(',', $this->config->get('export_fields', 'name,email'));
        $coreFields = [1, 2, $fieldClass->getLanguageFieldId()];
        ?>
		<div class="cell grid-x margin-bottom-1">
            <?php
            foreach ($fields as $field) {
                if (is_object($field)) {
                    $type = 'custom';
                    $fieldName = $field->name;
                    $fieldValue = $field->id;
                    if ($field->type === 'file' || in_array($field->id, $coreFields)) {
                        continue;
                    }
                } else {
                    $type = 'core';
                    $fieldName = $field;
                    $fieldValue = $fieldName;
                    if (in_array($fieldName, ['id', 'automation'])) {
                        continue;
                    }
                }
                ?>
				<div class="cell large-6 xlarge-3">
					<input <?php acym_checked(in_array($fieldValue, $defaultFields)); ?>
							id="checkbox__and___<?php echo acym_escape($fieldName); ?>"
							type="checkbox"
							name="<?php echo acym_escape('acym_action[actions][__and__][export]['.$type.']['.$fieldValue.']'); ?>"
							value="<?php echo acym_escape($fieldName); ?>">
					<label for="checkbox__and___<?php echo acym_escape($fieldName); ?>"><?php echo acym_escapeHtml($fieldName); ?></label>
				</div>
            <?php } ?>
			<div class="cell large-6 xlarge-3">
				<input <?php acym_checked(in_array('subscribe_date', $defaultFields)); ?>
						id="checkbox__and___subscribe_date"
						type="checkbox"
						name="acym_action[actions][__and__][export][special][subscribe_date]"
						value="subscribe_date">
				<label for="checkbox__and___subscribe_date"><?php echo acym_escapeHtml(acym_translation('ACYM_SUBSCRIPTION_DATE')); ?></label>
			</div>
		</div>
		<div class="cell medium-6 xlarge-3 grid-x margin-bottom-1">
			<div class="cell"><?php echo acym_escapeHtml(acym_translation('ACYM_SEPARATOR')); ?></div>
			<div class="cell">
                <?php acym_select(
                    [
                        'semicol' => acym_translation('ACYM_SEMICOLON'),
                        'comma' => acym_translation('ACYM_COMMA'),
                    ],
                    'acym_action[actions][__and__][export][separator]',
                    $this->config->get('export_separator', 'comma'),
                    ['class' => 'acym__select'],
                    'value',
                    'text',
                    null,
                    false,
                    true
                ); ?>
			</div>
		</div>
		<div class="cell medium-6 xlarge-3 grid-x margin-bottom-1">
			<div class="cell"><?php echo acym_escapeHtml(acym_translation('ACYM_ENCODING')); ?></div>
			<div class="cell">
                <?php
                $encodingHelper = new EncodingHelper();
                $encodingHelper->charsetField(
                    'acym_action[actions][__and__][export][charset]',
                    $this->config->get('export_charset', 'UTF-8'),
                    ['class' => 'acym__select'],
                    true
                );
                ?>
			</div>
		</div>
		<div class="cell xlarge-6 xxlarge-5 grid-x">
			<label class="cell acym_vcenter margin-left-0" for="action__and__exportpath">
                <?php echo acym_escapeHtml(acym_translation('ACYM_EXPORT_FILE_NAME_IN_LOGS_FOLDER')); ?>
			</label>
			<input class="cell"
			       type="text"
			       name="acym_action[actions][__and__][export][path]"
			       value="export_%Y_%m_%d.csv"
			       id="action__and__exportpath" />
		</div>
        <?php
    }

    public function onAcymProcessAction_export(&$cquery, $action)
    {
        $dateTags = ['%Y', '%m', '%d', '%H', '%i', '%s'];
        $dateParts = explode('-', date('Y-m-d-H-i-s'));
        $defaultFileName = str_replace($dateTags, $dateParts, 'export_%Y-%m-%d.csv');
        $fileName = empty($action['path']) ? $defaultFileName : str_replace($dateTags, $dateParts, basename(str_replace('\\', '/', $action['path'])));
        if (!preg_match('#^[a-z0-9_\-]+\.csv$#i', $fileName)) {
            $fileName = $defaultFileName;
        }

        $pathtolog = acym_getLogPath($fileName, true);

        if (empty($action['core']) && empty($action['custom'])) {
            return '['.acym_translation('ACYM_EXPORT_SUBSCRIBERS').'] '.acym_translation('ACYM_EXPORT_SELECT_FIELD');
        }

        if (empty($action['core'])) {
            $action['core'] = [];
        }
        if (empty($action['custom'])) {
            $action['custom'] = [];
        }
        if (empty($action['special'])) {
            $action['special'] = [];
        }

        acym_increasePerf();
        $select = ['user.`id`'];
        foreach ($action['core'] as $oneField) {
            $select[] = 'user.`'.acym_secureDBColumn($oneField).'`';
        }
        $query = $cquery->getQuery($select);

        $exportHelper = new ExportHelper();
        $realSeparators = ['comma' => ',', 'semicol' => ';'];
        $error = $exportHelper->exportCSV($query, $action['core'], $action['custom'], $action['special'], $realSeparators[$action['separator']], $action['charset'], $pathtolog);

        if (empty($error)) {
            return acym_translationSprintf('ACYM_USERS_EXPORTED', $pathtolog);
        } else {
            return '['.acym_translation('ACYM_EXPORT_SUBSCRIBERS').'] '.$error;
        }
    }

    public function onAcymDeclareSummary_actions(&$automation)
    {
        if (!empty($automation['export'])) {
            $automation = acym_translation('ACYM_ALL_SUBSCRIBER_WILL_BE_EXPORTED');
        }
    }
}
