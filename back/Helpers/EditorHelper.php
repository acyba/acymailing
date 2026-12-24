<?php

namespace AcyMailing\Helpers;

use AcyMailing\Classes\MailClass;
use AcyMailing\Classes\UserClass;
use AcyMailing\Classes\ZoneClass;
use AcyMailing\Core\AcymObject;
use AcyMailing\Types\DtextType;
use Joomla\CMS\Editor\Editor as Editor;
use Joomla\CMS\Factory;

class EditorHelper extends AcymObject
{
    // Mirrors EMAIL_CANVAS_WIDTH in media/assets/js/blockEditor/src/documents/editor/emailDefaults.ts — the two
    // must stay in step, and both match WYSID's Foundation for Emails $global-width.
    public const CANVAS_WIDTH = 580;

    private string $width = '95%';
    private string $height = '600';

    private int $cols = 100;
    private int $rows = 30;

    private $myEditor;
    public string $editor = '';

    private string $editorContent = '';
    private array $editorConfig = [];
    private array $emailsTest;
    private string $name = 'editor_content';

    public string $settings = 'editor_settings';
    public string $stylesheet = 'editor_stylesheet';
    public string $content = '';
    public int $mailId = 0;
    public bool $automation = false;
    public bool $walkThrough = false;

    // Used in the d&d
    public array $data = [];
    private string $defaultTemplate = '';

    public string $autoSave;

    public function display(): void
    {
        if ($this->isBlocksMode()) {
            $this->displayBlocksMode();
        } elseif ($this->isDragAndDrop()) {
            $this->displayDragAndDropMode();
        } else {
            $this->displaySiteEditorMode();
        }
    }

    public function isBlocksMode(): bool
    {
        if ($this->editor === 'BlocksEditor') {
            return true;
        }

        // Mails/Edition exposes the mail as `mail`, Campaigns/Edition as `mailInformation`.
        $mail = $this->data['mail'] ?? $this->data['mailInformation'] ?? null;

        return is_object($mail) && self::isBlockEditorMail($mail);
    }

    public function isDragAndDrop(): bool
    {
        return strpos($this->content, 'acym__wysid__template') !== false || $this->editor === 'acyEditor';
    }

    /**
     * The blocks and site editors render DtextType, the drag and drop one has its own picker inside the editor
     */
    public function hasDtextPicker(): bool
    {
        return $this->isBlocksMode() || !$this->isDragAndDrop();
    }

    /**
     * Editor of a new empty mail on the rare paths that offer no choice (walkthrough, unknown type_editor)
     */
    public static function getDefaultEditor(): string
    {
        return 'acyEditor';
    }

    public static function getEditorChoice(string $link): string
    {
        $editors = [
            'BlocksEditor' => [
                'name' => acym_translation('ACYM_BLOCK_EDITOR'),
                'description' => acym_translation('ACYM_BLOCK_EDITOR_CHOICE_DESC'),
                'beta' => true,
            ],
            'acyEditor' => [
                'name' => acym_translation('ACYM_DD_EDITOR'),
                'description' => acym_translation('ACYM_DD_EDITOR_CHOICE_DESC'),
                'beta' => false,
            ],
        ];

        $choices = '<div class="cell grid-x grid-margin-x acym__templates__editor-choice">';
        $choices .= '<h2 class="cell text-center acym__templates__editor-choice__title">'.acym_escapeHtml(acym_translation('ACYM_CHOOSE_EMAIL_EDITOR')).'</h2>';
        foreach ($editors as $editor => $choice) {
            $choices .= '<a href="'.acym_escapeUrl($link.'&type_editor='.$editor).'"'
                        .' class="cell medium-auto button margin-top-1 acym__templates__editor-choice__option">';
            $choices .= '<span class="acym__templates__editor-choice__name">'.acym_escapeHtml($choice['name']);
            if ($choice['beta']) {
                $choices .= ' <span class="acym__editor-badge__beta">'.acym_escapeHtml(acym_translation('ACYM_BETA')).'</span>';
            }
            $choices .= '</span>';
            $choices .= '<span class="acym__templates__editor-choice__desc">'.acym_escapeHtml($choice['description']).'</span>';
            $choices .= '</a>';
        }

        return $choices.'</div>';
    }

    public static function getConvertLink(string $editLink, string $class): string
    {
        return '<a class="button button-secondary acym__button--compact '.acym_escape($class).'" href="'.acym_escapeUrl($editLink.'&type_editor=BlocksEditor').'">'
               .'<i class="acymicon-autorenew" aria-hidden="true"></i>'
               .acym_escapeHtml(acym_translation('ACYM_CONVERT_TO_BLOCK_EDITOR')).'</a>';
    }

    /**
     * Content of the "Create" modal of the templates listing: one button per editor, all on the same footing
     */
    public static function getCreateTemplateButtons(): string
    {
        $editors = [
            'html' => acym_escapeHtml(acym_translation('ACYM_HTML_EDITOR')),
            'acyEditor' => acym_escapeHtml(acym_translation('ACYM_DD_EDITOR')),
            'BlocksEditor' => acym_escapeHtml(acym_translation('ACYM_BLOCK_EDITOR'))
                              .' <span class="acym__editor-badge__beta">'.acym_escapeHtml(acym_translation('ACYM_BETA')).'</span>',
        ];

        $buttons = '';
        foreach ($editors as $editor => $label) {
            $buttons .= '<button type="button" data-task="edit" data-editor="'.$editor.'"'
                        .' class="acym__create__template button cell medium-auto margin-top-1">'
                        .$label.'</button>';
        }

        return '<div class="cell grid-x grid-margin-x">'.$buttons.'</div>';
    }

    /**
     * Badge shown on a template thumbnail: the editor that opens it, with an icon and a word (not only a color)
     */
    public static function getEditorBadge(object $mail): string
    {
        $badges = [
            'BlocksEditor' => ['blocks', 'acymicon-th', 'ACYM_EDITOR_BADGE_BLOCKS', 'ACYM_BLOCK_EDITOR'],
            'acyEditor' => ['dd', 'acymicon-arrows', 'ACYM_EDITOR_BADGE_DD', 'ACYM_DD_EDITOR'],
            'html' => ['html', 'acymicon-code', 'ACYM_EDITOR_BADGE_HTML', 'ACYM_HTML_EDITOR'],
        ];
        $editor = self::getEditorType($mail);
        [$modifier, $icon, $label, $title] = $badges[$editor];

        $badge = '<span class="acym__editor-badge acym__editor-badge--'.$modifier.'" title="'.acym_escape(acym_translation($title)).'">';
        $badge .= '<i class="'.$icon.'" aria-hidden="true"></i> '.acym_escapeHtml(acym_translation($label));
        if ($editor === 'BlocksEditor') {
            $badge .= ' <span class="acym__editor-badge__beta">'.acym_escapeHtml(acym_translation('ACYM_BETA')).'</span>';
        }

        return $badge.'</span>';
    }

    /**
     * The editor that opens the mail: 'BlocksEditor', 'acyEditor' (drag and drop) or 'html'
     */
    public static function getEditorType(object $mail): string
    {
        if (self::isBlockEditorMail($mail)) {
            return 'BlocksEditor';
        }

        // drag_editor is derived from the body (MailClass) and can be stale on older rows
        if (!empty($mail->drag_editor) || strpos($mail->body ?? '', 'acym__wysid__template') !== false) {
            return 'acyEditor';
        }

        return 'html';
    }

    public static function isBlockEditorMail(object $mail): bool
    {
        $mailSettings = $mail->mail_settings ?? null;
        if (is_string($mailSettings) && $mailSettings !== '') {
            $mailSettings = json_decode($mailSettings, true);
        }

        return is_array($mailSettings) && !empty($mailSettings['blocksJson']);
    }

    /**
     * The Block Editor document stored in mail_settings.blocksJson, '' when the mail has none
     */
    public static function getBlocksJson(object $mail): string
    {
        $mailSettings = $mail->mail_settings ?? null;
        if (is_string($mailSettings) && $mailSettings !== '') {
            $mailSettings = json_decode($mailSettings, true);
        }

        if (!is_array($mailSettings) || empty($mailSettings['blocksJson'])) {
            return '';
        }

        return is_string($mailSettings['blocksJson']) ? $mailSettings['blocksJson'] : json_encode($mailSettings['blocksJson']);
    }

    /**
     * A translation / A/B version shares the main mail's mail_settings but keeps its own blocks document
     */
    public static function getVersionMailSettings(string $mainMailSettings, string $versionBlocksJson): string
    {
        $mailSettings = json_decode($mainMailSettings, true);
        if (!is_array($mailSettings)) {
            $mailSettings = [];
        }

        if ($versionBlocksJson === '') {
            unset($mailSettings['blocksJson']);
        } else {
            $mailSettings['blocksJson'] = $versionBlocksJson;
        }

        return json_encode((object)$mailSettings);
    }

    private function displayJoomla(): void
    {
        $dtextType = new DtextType();
        $dtextType->displayButton(
            [
                'icon' => 'acymicon-chevrons',
                'text' => acym_translation('ACYM_INSERT_DYNAMIC_TEXT'),
                'class' => 'button button-secondary margin-bottom-0 margin-top-1',
            ]
        );

        $this->editor = acym_getCMSConfig('editor', 'tinymce');

        if (!class_exists('Joomla\CMS\Editor\Editor')) {
            $this->myEditor = Factory::getEditor($this->editor);
        } else {
            $this->myEditor = Editor::getInstance($this->editor);
        }
        $this->myEditor->initialise();

        // We allow the background parameter on tr,table and td.
        $this->editorConfig['extended_elements'] = 'table[background|cellspacing|cellpadding|width|align|bgcolor|border|style|class|id],tr[background|width|bgcolor|style|class|id|valign],td[background|width|align|bgcolor|valign|colspan|rowspan|height|style|class|id|nowrap]';

        if (!empty($this->mailId)) {
            //Load Css editor
            $cssurl = acym_completeLink((acym_isAdmin() ? '' : 'front').'mails&task=loadCSS&id='.$this->mailId.'&time='.time());
            $classMail = new MailClass();
            $filepath = $classMail->createTemplateFile($this->mailId);

            if ($this->editor === 'tinymce') {
                $this->editorConfig['content_css_custom'] = $cssurl.'&local=http';
                $this->editorConfig['content_css'] = '0';

                // We disable this for Joomla 4 because it might do a fatal due to Joomla 4 TinyMCE params not well formatted
                if (!ACYM_J40) {
                    // Joomla broke the custom css feature in the v3.9.21 so we have to do this
                    $access = [];
                    for ($i = 1; $i < 20; $i++) {
                        $access[] = $i;
                    }

                    $this->editorConfig['configuration'] = (object)[
                        'toolbars' => (object)['AcyCustomCSS' => []],
                        'setoptions' => [
                            'AcyCustomCSS' => (object)[
                                'access' => $access,
                                'content_css' => '0',
                                'content_css_custom' => $cssurl.'&local=http',
                            ],
                        ],
                    ];
                }
            } elseif ($this->editor === 'jckeditor' || $this->editor === 'fckeditor') {
                //For jckeditor, we need to create a fake template.css file... lets do that on the template/css/folder
                $this->editorConfig['content_css_custom'] = $filepath;
                $this->editorConfig['content_css'] = '0';
                $this->editorConfig['editor_css'] = '0';
            } else {
                //We still create the file so that the user can link to it manually
                $fileurl = str_replace(DS, '/', ACYM_MEDIA_FOLDER).'templates/css/template_'.$this->mailId.'.css?time='.time();
                $this->editorConfig['custom_css_url'] = $cssurl;
                $this->editorConfig['custom_css_file'] = $fileurl;
                $this->editorConfig['custom_css_path'] = $filepath;

                // Can be useful for JCE integration for example
                if (!empty($filepath)) {
                    acym_setVar('acycssfile', $fileurl);
                }
            }
        }

        // phpcs:disable WordPress.Security.EscapeOutput.OutputNotEscaped -- Displaying the CMS editor, cannot be escaped. For Joomla editors.
        if (empty($this->editorContent)) {
            $this->content = acym_escapeHtml($this->content);
            ob_start();

            echo $this->myEditor->display(
                $this->name,
                $this->content,
                $this->width,
                $this->height,
                $this->cols,
                $this->rows,
                ['pagebreak', 'readmore'],
                null,
                'com_content',
                null,
                $this->editorConfig
            );

            $this->editorContent = ob_get_clean();
        }

        if (method_exists($this->myEditor, 'save')) {
            acym_addScript(true, 'function acyOnSaveEditor(){'.$this->myEditor->save($this->name).'}');
        }

        echo $this->editorContent;
        // phpcs:enable WordPress.Security.EscapeOutput.OutputNotEscaped
    }

    private function displayWordPress(): void
    {
        add_filter('mce_external_plugins', [$this, 'addPlugins']);
        add_filter('mce_buttons', [$this, 'addButtons']);
        add_filter('mce_buttons_2', [$this, 'addButtonsToolbar']);
        add_action('media_buttons', [$this, 'addDtextButton']);

        $mailClass = new MailClass();

        $mail = $mailClass->getOneById($this->mailId);
        $stylesheet = empty($mail) ? '' : trim(preg_replace('/\s\s+/', ' ', $mailClass->buildCSS($mail->stylesheet)));
        $stylesheet = str_replace(['"', "\r\n", "\n"], ['\"', '', ''], $stylesheet);

        $options = [
            'editor_css' => '<style type="text/css">
                                .alignleft{float:left;margin:0.5em 1em 0.5em 0;}
                                .aligncenter{display: block;margin-left: auto;margin-right: auto;}
                                .alignright{float: right;margin: 0.5em 0 0.5em 1em;}
                             </style>',
            'editor_height' => $this->height,
            'textarea_rows' => $this->rows,
            'wpautop' => false,
            'tinymce' => [
                'content_css' => '',
                'content_style' => '.alignleft{float:left;margin:0.5em 1em 0.5em 0;} .aligncenter{display: block;margin-left: auto;margin-right: auto;} .alignright{float: right;margin: 0.5em 0 0.5em 1em;}'.$stylesheet,
            ],
        ];

        wp_editor($this->content, $this->name, $options);
    }

    public function addDtextButton(string $editor_id = 'content'): void
    {
        static $instance = 0;
        ++$instance;

        printf(
            '<button type="button" class="button" id="acym__dtext__button" data-editor="%s"><i class="acymicon-chevrons"></i> %s</button>',
            acym_escape($editor_id),
            acym_escapeHtml(acym_translation('ACYM_INSERT_DYNAMIC_TEXT'))
        );
    }

    // Used in partial editor
    private function getWYSIDSettings(): string
    {
        $ctrl = acym_getVar('string', 'ctrl');
        if ($this->isResetCampaign() || !in_array($ctrl, ['dashboard', 'mails', 'campaigns', 'frontmails', 'frontcampaigns'])) {
            return '{}';
        }

        $mailId = acym_getVar('int', 'from', 0);
        if (empty($mailId)) {
            if ($this->settings !== 'editor_settings') {
                return $this->settings;
            }

            $mailId = acym_getVar('int', 'id');
            $campaignId = acym_getVar('int', 'campaignId');
            if (!empty($campaignId) && $ctrl === 'campaigns') {
                $mailId = acym_loadResult('SELECT mail_id FROM #__acym_campaign WHERE id = '.intval($campaignId));
            }

            if (empty($mailId)) {
                return '{}';
            }
        }

        $settings = acym_loadResult('SELECT settings FROM #__acym_mail WHERE id = '.intval($mailId));

        return empty($settings) ? '{}' : $settings;
    }

    // Used in partial editor
    private function getWYSIDStylesheet(): string
    {
        $ctrl = acym_getVar('string', 'ctrl');
        if ($this->isResetCampaign() || !in_array($ctrl, ['mails', 'campaigns', 'frontmails', 'frontcampaigns'])) {
            return '';
        }

        $mailId = acym_getVar('int', 'from', 0);
        if (empty($mailId)) {
            if ($this->stylesheet !== 'editor_stylesheet') {
                return $this->stylesheet;
            }

            $mailId = acym_getVar('int', 'id');
            $campaignId = acym_getVar('int', 'campaignId');
            if (!empty($campaignId) && in_array($ctrl, ['campaigns', 'frontcampaigns'])) {
                $mailId = acym_loadResult('SELECT mail_id FROM #__acym_campaign WHERE id = '.intval($campaignId));
            }
        }

        $notification = acym_getVar('string', 'notification');
        if (!empty($mailId)) {
            $stylesheet = acym_loadResult('SELECT stylesheet FROM #__acym_mail WHERE id = '.intval($mailId));
        } elseif (!empty($notification)) {
            $stylesheet = acym_loadResult(
                'SELECT stylesheet 
                FROM #__acym_mail 
                WHERE `type` = '.acym_escapeDB(MailClass::TYPE_NOTIFICATION).' 
                    AND `name` = '.acym_escapeDB($notification)
            );
        }

        return empty($stylesheet) ? '' : $stylesheet;
    }

    private function isResetCampaign(): bool
    {
        $fromId = acym_getVar('int', 'from', 0);

        return -1 === $fromId;
    }

    /**
     * Methods used to add buttons to the WordPress editor
     */
    private function addButtonAtPosition(array &$buttons, string $newButton, string $after): void
    {
        $position = array_search($after, $buttons);

        if ($position === false) {
            array_push($buttons, 'separator', $newButton);
        } else {
            array_splice($buttons, $position + 1, 0, $newButton);
        }
    }

    public function addPlugins(array $plugins): array
    {
        $plugins['table'] = ACYM_JS.'tinymce/table.min.js';

        return $plugins;
    }

    public function addButtons(array $buttons): array
    {
        $position = array_search('wp_more', $buttons);
        if ($position !== false) {
            $buttons[$position] = '';
        }

        array_unshift($buttons, 'separator', 'fontsizeselect');
        array_unshift($buttons, 'separator', 'fontselect');
        array_push($buttons, 'separator', 'table');

        $this->addButtonAtPosition($buttons, 'alignjustify', 'alignright');
        $this->addButtonAtPosition($buttons, 'underline', 'italic');
        $this->addButtonAtPosition($buttons, 'strikethrough', 'underline');

        return $buttons;
    }

    public function addButtonsToolbar(array $buttons): array
    {
        $position = array_search('strikethrough', $buttons);
        if ($position !== false) {
            $buttons[$position] = '';
        }
        $this->addButtonAtPosition($buttons, 'backcolor', 'forecolor');

        return $buttons;
    }

    public function getSettingsStyle($settings): string
    {
        if (empty($settings)) {
            return '';
        }

        if (is_string($settings) && substr($settings, 0, 2) === '{"') {
            $settings = json_decode($settings, true);
        }

        if (!is_array($settings)) {
            return '';
        }

        $styles = '';
        foreach ($settings as $element => $rules) {
            // The Block Editor also stores scalars here (`customCss`): iterating one raises a warning that
            // display_errors prints into the JSON of the running AJAX call, which then reports a failure.
            if (!is_array($rules)) {
                continue;
            }

            $element = preg_replace('/[<>{};]/', '', $element);
            $values = '';
            foreach ($rules as $ruleName => $value) {
                if ($ruleName == 'overridden' || !is_scalar($value)) continue;
                $values .= preg_replace('/[<>{};]/', '', $ruleName).': '.preg_replace('/[<>{};]/', '', (string)$value).';';
            }
            $styles .= '#acym__wysid__template .acym__wysid__column__element__td .acym__wysid__tinymce--text '.$element.':not(.acym__wysid__content-no-settings-style){';
            $styles .= $values;
            $styles .= '}';

            $styles .= '#acym__wysid__template .acym__wysid__column__element__td .acymailing_content '.$element.':not(.acym__wysid__content-no-settings-style){';
            $styles .= $values;
            $styles .= '}';
        }

        return $styles;
    }

    private function getDefaultColors(): string
    {
        $mailSettings = new \stdClass();
        if (isset($this->data['mail']->mail_settings) && !empty($this->data['mail']->mail_settings)) {
            $mailSettings = json_decode($this->data['mail']->mail_settings, false);
        } elseif (isset($this->data['mailInformation']->mail_settings) && !empty($this->data['mailInformation']->mail_settings)) {
            $mailSettings = json_decode($this->data['mailInformation']->mail_settings, false);
        }

        if (!empty($mailSettings->mainColors)) {
            return $mailSettings->mainColors;
        }

        return '';
    }

    private function displayDragAndDropMode()
    {
        ob_start();
        include acym_getPartial('editor', 'default_template');
        $this->defaultTemplate = ob_get_clean();

        acym_disableCmsEditor();
        $currentEmail = acym_currentUserEmail();
        $this->emailsTest = [$currentEmail => $currentEmail];
        acym_addScript(false, ACYM_JS.'tinymce/tinymce.min.js?v='.filemtime(ACYM_MEDIA.'js'.DS.'tinymce/tinymce.min.js'));

        $data = $this->data;
        $data['editor'] = $this;
        $mailId = empty($data['mail']->mail_id) ? (empty($data['mail']->id) ? 0 : $data['mail']->id) : $data['mail']->mail_id;
        $data['tabHelper'] = new TabHelper();
        $data['plugins'] = acym_trigger('dynamicText', [$mailId]);
        usort(
            $data['plugins'],
            function ($a, $b) {
                return strtolower($a->name ?? '') > strtolower($b->name ?? '') ? 1 : -1;
            }
        );

        $zoneClass = new ZoneClass();
        $data['custom_zones'] = $zoneClass->getAll();
        usort($data['custom_zones'], function ($a, $b) {
            return strtolower($a->name) > strtolower($b->name) ? 1 : -1;
        });

        acym_setVar('mail_id', $mailId);
        acym_setVar('mail_type', empty($data['mail']->type) ? '' : $data['mail']->type);
        acym_setVar('automation', $this->automation ? 1 : 0);

        include acym_getPartial('editor', 'editor_wysid');
    }

    private function displaySiteEditorMode()
    {
        // Outside of the Acy wrapper to prevent foundation from breaking the 100 different editors we could have here

        // Close acym_content div
        if (acym_isLeftMenuNecessary()) {
            echo '</div>';
        }

        // Close acym_wrapper div and open the no foundation div
        echo '</div><div class="acym_no_foundation">';

        // Display the editor
        acym_setVar('mail_id', $this->mailId);
        $dtextType = new DtextType();
        $dtextType->display(['withButton' => false]);

        $method = 'display{__CMS__}';
        $this->$method();

        // The view renderer will close the acym_content div, but since we already closed it, we open a fake one
        if (acym_isLeftMenuNecessary()) {
            echo '<div>';
        }
    }

    private function displayBlocksMode()
    {
        $emptyJsonDocument = '{"root":{"type":"EmailLayout","data":{"backdropColor":"#F5F5F5","canvasColor":"#FFFFFF","textColor":"#262626","fontFamily":"MODERN_SANS","childrenIds":[]}}}';

        $mailObject = $this->data['mail'] ?? $this->data['mailInformation'] ?? null;

        $jsonDocument = is_object($mailObject) ? self::getBlocksJson($mailObject) : '';
        if ($jsonDocument === '') {
            $jsonDocument = $emptyJsonDocument;
        }

        $htmlBody = $this->content;

        // With an empty hidden input, the WYSID preview helper falls back to `$('#acym__wysid__template').html()`,
        // which renders a literal "undefined" in Block Editor mode: seed a non-empty wrapper.
        $emailIsBlank = $htmlBody === '';
        if ($emailIsBlank) {
            $htmlBody = '<div></div>';
        }

        $pendingWysidConversion = !$emailIsBlank
                                  && $jsonDocument === $emptyJsonDocument
                                  && strpos($htmlBody, 'acym__wysid__template') !== false;

        $mailId = $this->mailId;
        $ctrl = acym_getVar('string', 'ctrl', 'mails');

        // Same rules as WYSID: the save_thumbnail option (ACYM_SAVE_THUMBNAIL) and the "Save as template" button of top_toolbar.php
        $saveThumbnail = acym_isAdmin() && (int)$this->config->get('save_thumbnail', 1) === 1;
        $type = acym_getVar('cmd', 'type', '');
        $canSaveAsTemplate = acym_isAdmin()
            && acym_isAllowed('mails')
            && ('campaigns' === $ctrl || ('mails' === $ctrl && in_array($type, [MailClass::TYPE_WELCOME, MailClass::TYPE_UNSUBSCRIBE])));

        $previewBody = $this->buildPreviewBody($htmlBody);

        $pluginsRaw = acym_trigger('getPossibleIntegrations');
        $plugins = [];
        foreach ($pluginsRaw as $plugin) {
            if (!empty($plugin)) {
                $plugins[] = $plugin;
            }
        }

        if (ACYM_CMS === 'wordpress') {
            $ajaxUrl = admin_url('admin-ajax.php').'?action='.ACYM_COMPONENT.'_router&'.acym_noTemplate().'&'.acym_getFormToken();
        } else {
            $ajaxUrl = acym_isAdmin()
                ? 'index.php?option='.ACYM_COMPONENT.'&'.acym_noTemplate().'&'.acym_getFormToken()
                : acym_rootURI().'index.php?option='.ACYM_COMPONENT.'&'.acym_noTemplate().'&'.acym_getFormToken();
        }

        // The dynamic text picker is rendered by the integrations themselves, they read the mail context from the request
        acym_setVar('mail_id', $mailId);
        acym_setVar('mail_type', empty($mailObject->type) ? '' : $mailObject->type);
        acym_setVar('automation', $this->automation ? 1 : 0);

        $dtextType = new DtextType();
        $dtextType->display(['withButton' => false]);
        ?>
        <input type="hidden"
               class="acym__wysid__hidden__save__content"
               id="editor_content"
               name="editor_content"
               value="<?php echo htmlspecialchars($htmlBody, ENT_QUOTES, 'UTF-8'); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped without acym_escape on purpose: it never re-encodes entities, and this value must reach the JS byte for byte. ?>">
        <input type="hidden"
               class="acym__hidden__mail__content"
               value="<?php echo htmlspecialchars($previewBody, ENT_QUOTES, 'UTF-8'); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped without acym_escape on purpose: it never re-encodes entities, and this value must reach the JS byte for byte. ?>">
        <input type="hidden"
               id="editor_content_json"
               name="editor_content_json"
               value="<?php echo htmlspecialchars($jsonDocument, ENT_QUOTES, 'UTF-8'); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped without acym_escape on purpose: it never re-encodes entities, and this value must reach the JS byte for byte. ?>">
        <input type="hidden"
               id="acym_opened_email"
               value="<?php echo htmlspecialchars($jsonDocument, ENT_QUOTES, 'UTF-8'); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped without acym_escape on purpose: it never re-encodes entities, and this value must reach the JS byte for byte. ?>">
        <input type="hidden"
               id="editor_autosave_content"
               value="<?php echo isset($this->autoSave) ? htmlspecialchars($this->autoSave, ENT_QUOTES, 'UTF-8') : ''; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped without acym_escape on purpose: it never re-encodes entities, and this value must reach the JS byte for byte. ?>">
        <?php
        // Global styles live in WYSID's columns (mail.settings + mail_settings.mainColors): seeded here so that
        // loadGlobalStyles() restores a block email's palette and a converted WYSID email keeps its look.
        ?>
        <input type="hidden"
               id="editor_settings"
               name="editor_settings"
               value="<?php echo acym_escape($this->getWYSIDSettings()); ?>">
        <input type="hidden"
               id="main_colors"
               name="main_colors"
               value="<?php echo acym_escape($this->getDefaultColors()); ?>">

        <div id="acym__wysid__edit" class="cell grid-x margin-top-1">
            <div class="cell medium-auto"></div>
            <div class="cell <?php echo acym_isAdmin() ? 'xxlarge-9' : ''; ?> grid-x grid-margin-x acym__content">
                <?php
                // Same versions switcher as WYSID (editor_versions.js), each version also carries its blocks document
                $data = $this->data;
                $data['editor'] = $this;
                if (!empty($data['multilingual']) || !empty($data['abtest'])) {
                    include acym_getPartial('editor', 'versions');
                    $preheaderSize = 'large-6';
                    include acym_getView('campaigns', 'edit_email_info_content', true);
                }
                ?>
                <div class="cell grid-x align-center padding-1 padding-bottom-0">
                    <div class="cell medium-auto hide-for-small-only"></div>
                    <button id="acym__block__edit__button" type="button" class="cell button xlarge-3 large-4 medium-5 margin-bottom-0">
                        <i class="acymicon-edit"></i>
                        <?php echo acym_translation('ACYM_EDIT_MAIL'); ?>
                    </button>
                    <div class="cell medium-auto hide-for-small-only"></div>
                </div>

                <div class="cell grid-x" id="acym__wysid__edit__preview">
                    <?php
                    if (!empty($data['multilingual'])) {
                        acym_tooltip(
                            [
                                'hoveredText' => '<div id="acym__wysid__edit__preview__reset__content"><i class="acymicon-rotate-left"></i></div>',
                                'textShownInTooltip' => acym_translation('ACYM_REMOVE_TRANSLATION_DESC'),
                                'classContainer' => 'acym__wysid__edit__preview__reset is-hidden',
                            ]
                        );
                    }
                    ?>
                    <div class="cell medium-auto hide-for-small-only"></div>
                    <?php
                    $classes = '';
                    if (acym_isAdmin()) {
                        if (!$this->walkThrough) {
                            $classes = 'large-10 xxlarge-9';
                        }
                    }
                    ?>
                    <div id="acym__wysid__email__preview" class="acym__email__preview grid-x cell <?php echo $classes; ?> margin-top-1"></div>
                    <div class="cell medium-auto hide-for-small-only"></div>
                </div>
            </div>
            <div class="cell medium-auto"></div>
        </div>

        <div
            id="acym_editor_container"
            style="display: none;"
            data-acym-ajax="<?php echo acym_escape($ajaxUrl); ?>"
            data-acym-mail-id="<?php echo intval($mailId); ?>"
            data-acym-ctrl="<?php echo acym_escape($ctrl); ?>"
            data-acym-auto-open="<?php echo $emailIsBlank || $pendingWysidConversion ? '1' : '0'; ?>"
            data-acym-convert-wysid="<?php echo $pendingWysidConversion ? '1' : '0'; ?>"
            data-acym-media-url="<?php echo acym_escape(ACYM_MEDIA_URL); ?>"
            data-acym-test-email="<?php echo acym_escape(acym_currentUserEmail()); ?>"
            data-acym-plugins="<?php echo acym_escape(json_encode($plugins)); ?>"
            data-acym-save-thumbnail="<?php echo $saveThumbnail ? '1' : '0'; ?>"
            data-acym-save-as-template="<?php echo $canSaveAsTemplate ? '1' : '0'; ?>"
            data-acym-session-lifetime="<?php echo intval(ini_get('session.gc_maxlifetime')); ?>"
            data-acym-social-icons="<?php echo acym_escape(acym_config()->get('social_icons', '{}')); ?>"
            data-acym-social-names="<?php echo acym_escape(acym_config()->get('social_names', '{}')); ?>"
            data-acym-giphy-key="<?php echo acym_escape(acym_config()->get('giphy_key', '')); ?>"
            data-acym-unsplash-key="<?php echo acym_escape(acym_config()->get('unsplash_key', '')); ?>"
        ></div>
        <?php
        if (ACYM_CMS === 'joomla') {
            ?>
            <style>
                #acym__upload__modal__joomla-image #acym__upload__modal__joomla-image__ui {
                    height: 650px;
                    max-width: 1000px;
                    position: relative;
                    margin: 75px auto 0;
                    padding: 5px;
                }
                #acym__upload__modal__joomla-image #acym__upload__modal__joomla-image__ui iframe {
                    width: 100%;
                    height: 90%;
                    border: none;
                }
            </style>
            <?php
            include acym_getPartial('joomla', 'media_modal');
        }
    }

    private function buildPreviewBody(string $htmlBody): string
    {
        if ($htmlBody === '' || $htmlBody === '<div></div>') {
            return $htmlBody;
        }

        $pluginHelper = new PluginHelper();
        $email = $pluginHelper->createDummyEmailObject($this->mailId, $htmlBody, $htmlBody);

        @acym_trigger('replaceContent', [&$email, false]);

        $userClass = new UserClass();
        $userEmail = acym_currentUserEmail();
        $user = $userClass->getOneByEmail($userEmail);

        if (empty($user)) {
            $user = new \stdClass();
            $user->email = $userEmail;
            $user->name = acym_currentUserName();
            $user->cms_id = acym_currentUserId();
            $user->confirmed = 0;
            $user->source = acym_isAdmin() ? 'Back-end' : 'Front-end';
        }

        @acym_trigger('replaceUserInformation', [&$email, &$user, false]);

        return is_string($email->body ?? null) ? $email->body : $htmlBody;
    }
}
