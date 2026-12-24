<?php

namespace AcyMailing\Classes;

use AcyMailing\Helpers\MailerHelper;
use AcyMailing\Helpers\PaginationHelper;
use AcyMailing\Helpers\PluginHelper;
use AcyMailing\Core\AcymClass;

class MailClass extends AcymClass
{
    const FIELDS_ENCODING = [
        'name',
        'subject',
        'body',
        'autosave',
        'preheader',
    ];

    const TYPE_STANDARD = 'standard';
    const TYPE_NOTIFICATION = 'notification';
    const TYPE_OVERRIDE = 'override';
    const TYPE_WELCOME = 'welcome';
    const TYPE_UNSUBSCRIBE = 'unsubscribe';
    const TYPE_AUTOMATION = 'automation';
    const TYPE_FOLLOWUP = 'followup';
    const TYPE_MAILBOX_ACTION = 'mailbox_action';
    const TYPE_TEMPLATE = 'template';
    const TYPE_SCENARIO = 'scenario';

    const ALL_TYPES = [
        self::TYPE_STANDARD,
        self::TYPE_NOTIFICATION,
        self::TYPE_OVERRIDE,
        self::TYPE_WELCOME,
        self::TYPE_UNSUBSCRIBE,
        self::TYPE_AUTOMATION,
        self::TYPE_FOLLOWUP,
        self::TYPE_MAILBOX_ACTION,
        self::TYPE_TEMPLATE,
        self::TYPE_SCENARIO,
    ];

    // Used by some sending methods to know the priority of a sent email (transactional => reset password / account confirmation...)
    const TYPES_TRANSACTIONAL = [
        self::TYPE_NOTIFICATION,
        self::TYPE_OVERRIDE,
        self::TYPE_WELCOME,
        self::TYPE_UNSUBSCRIBE,
        self::TYPE_TEMPLATE,
        self::TYPE_SCENARIO,
    ];

    // Types on which the click statistics are active
    const TYPES_WITH_STATS = [
        self::TYPE_STANDARD,
        self::TYPE_AUTOMATION,
        self::TYPE_WELCOME,
        self::TYPE_UNSUBSCRIBE,
        self::TYPE_FOLLOWUP,
        self::TYPE_MAILBOX_ACTION,
        self::TYPE_SCENARIO,
    ];

    // Types that don't let the user modify the name
    const TYPES_NO_NAME = [
        self::TYPE_NOTIFICATION,
        self::TYPE_OVERRIDE,
    ];

    const MAX_ALLOWED_TEMPLATE_FILES = 100;
    const MAX_ALLOWED_TEMPLATE_SIZE = 20971520;
    const ALLOWED_TEMPLATE_FILE_TYPES = [
        'image/jpeg',
        'image/png',
        'image/gif',
        'text/html',
        'image/x-ms-bmp',
        'image/bmp',
        'text/plain',
        'image/vnd.microsoft.icon',
    ];

    private array $templateNames = [];
    public array $exceptKeysDecode = [];

    public function __construct()
    {
        parent::__construct();

        $this->table = 'mail';
        $this->pkey = 'id';
    }

    /**
     * Get mails depending on filters (search, ordering, pagination)
     */
    public function getMatchingElements(array $settings = []): array
    {
        $query = 'SELECT mail.* FROM #__acym_mail AS mail';
        $queryCount = 'SELECT COUNT(mail.id) AS total FROM #__acym_mail AS mail';

        $filters = [];
        $tagJoin = '';

        // Tag filter
        if (!empty($settings['tag'])) {
            $tagJoin = ' JOIN #__acym_tag AS tag ON mail.id = tag.id_element ';
            $filters[] = 'tag.name = '.acym_escapeDB($settings['tag']);
            $filters[] = 'tag.type = "mail"';
        }
        $query .= $tagJoin;
        $queryCount .= $tagJoin;

        if (!empty($settings['search'])) {
            $filters[] = 'mail.name LIKE '.acym_escapeDB('%'.acym_utf8Encode($settings['search']).'%');
        }

        if (!empty($settings['gettingTemplates'])) {
            $filters[] = 'mail.type = '.acym_escapeDB(self::TYPE_TEMPLATE);
            if (!acym_isAdmin()) {
                $currentUserId = acym_currentUserId();
                $condition = 'mail.creator_id = '.intval($currentUserId);

                $userGroups = acym_getGroupsByUser($currentUserId);
                if (!empty($userGroups)) {
                    $condition .= ' OR access LIKE "%,'.implode(',%" OR access LIKE "%,', $userGroups).',%"';
                }

                $filters[] = $condition;
            }
        } else {
            if (!empty($settings['automation']) || empty($settings['onlyStandard'])) {
                $filters[] = 'mail.type != '.acym_escapeDB(self::TYPE_NOTIFICATION);
                $filters[] = 'mail.type != '.acym_escapeDB(self::TYPE_OVERRIDE);
            } else {
                $filters[] = 'mail.type IN ('.acym_escapeDB(self::TYPE_STANDARD).', '.acym_escapeDB(self::TYPE_TEMPLATE).')';
            }

            if (empty($settings['automation'])) {
                $filters[] = 'mail.type IN ('.acym_escapeDB(self::TYPE_TEMPLATE).', '.acym_escapeDB(self::TYPE_WELCOME).', '.acym_escapeDB(self::TYPE_UNSUBSCRIBE).')';
            }

            if (!empty($settings['creator_id'])) {
                $mailTypeCondition = 'mail.type IN ('.acym_escapeDB(self::TYPE_TEMPLATE).', '.acym_escapeDB(self::TYPE_WELCOME).', '.acym_escapeDB(self::TYPE_UNSUBSCRIBE).')';
                $userGroups = acym_getGroupsByUser($settings['creator_id']);
                $groupCondition = '(mail.access LIKE "%,'.implode(',%" OR mail.access LIKE "%,', $userGroups).',%")';
                $filter = 'mail.creator_id = '.intval($settings['creator_id']).' OR ('.$mailTypeCondition.' AND '.$groupCondition.')';

                if (!acym_isAdmin() && !empty($settings['element_tab'])) {
                    $filter = '('.$filter.') 
                            OR list.cms_user_id = '.intval($settings['creator_id']).' 
                            OR (list.access LIKE "%,'.implode(',%" OR list.access LIKE "%,', $userGroups).',%")';
                }

                $filters['list'] = '('.$filter.')';
            }
        }

        $filters[] = 'mail.parent_id IS NULL';

        if (!empty($settings['drag_editor'])) {
            $filters[] = 'mail.drag_editor = 1';
        }

        if (!empty($settings['element_tab'])) {
            $query = 'SELECT DISTINCT mail.*, mail_stat.sent as subscribers, mail_stat.open_unique FROM #__acym_mail AS mail';
            $query .= ' LEFT JOIN #__acym_mail_stat AS mail_stat ON mail.id = mail_stat.mail_id ';
            if (!empty($settings['tag'])) {
                $query .= ' JOIN #__acym_tag AS tag ON mail.id = tag.id_element ';
            }
            if (!acym_isAdmin()) {
                $query .= ' LEFT JOIN #__acym_list AS list ON list.'.acym_secureDBColumn($settings['element_tab']).'_id = mail.id';
            }
            $filters[] = 'mail.type = '.acym_escapeDB($settings['element_tab']);
        }

        if (!empty($filters)) {
            $query .= ' WHERE ('.implode(') AND (', $filters).')';
            if (!acym_isAdmin()) {
                unset($filters['list']);
            }
            $queryCount .= ' WHERE ('.implode(') AND (', $filters).')';
        }

        if (!empty($settings['ordering']) && !empty($settings['ordering_sort_order'])) {
            $query .= ' ORDER BY mail.'.acym_secureDBColumn($settings['ordering']).' '.acym_secureDBColumn(strtoupper($settings['ordering_sort_order']));
        }

        if (empty($settings['offset']) || $settings['offset'] < 0) {
            $settings['offset'] = 0;
        }

        if (empty($settings['elementsPerPage']) || $settings['elementsPerPage'] < 1) {
            $pagination = new PaginationHelper();
            $settings['elementsPerPage'] = $pagination->getListLimit();
        }

        $results['elements'] = $this->decode(acym_loadObjectList($query, '', $settings['offset'], $settings['elementsPerPage']));
        $results['total'] = acym_loadObject($queryCount);

        if (!empty($settings['element_tab'])) {
            $this->getAllListIdsForWelcomeUnsub($results['elements'], $settings['element_tab']);
        }

        $results['status'] = [];

        if (!empty($settings['element_tab'])) {
            $urlClickClass = new UrlClickClass();
            // In anonymous mode opens/clicks are counted globally, not per subscriber, so a percentage of recipients cannot be computed: display the total counts instead
            $anonymousStats = !empty($this->config->get('anonymous_stats', 0));

            for ($i = 0; $i < count($results['elements']); $i++) {
                $results['elements'][$i]->open = 0;
                $results['elements'][$i]->statsUnit = $anonymousStats ? '' : '%';

                if (empty($results['elements'][$i]->subscribers)) {
                    continue;
                }

                $clicksNb = $urlClickClass->getNumberUsersClicked([$results['elements'][$i]->id]);

                if ($anonymousStats) {
                    $results['elements'][$i]->open = (int)$results['elements'][$i]->open_unique;
                    $results['elements'][$i]->click = (int)$clicksNb;
                } else {
                    $results['elements'][$i]->open = number_format($results['elements'][$i]->open_unique / $results['elements'][$i]->subscribers * 100, 2);
                    $results['elements'][$i]->click = number_format($clicksNb / $results['elements'][$i]->subscribers * 100, 2);
                }
            }
        }

        return $results;
    }

    private function getAllListIdsForWelcomeUnsub(array $elements, string $type): void
    {
        if (empty($elements)) {
            return;
        }

        $column = $type === self::TYPE_WELCOME ? 'welcome_id' : 'unsubscribe_id';

        foreach ($elements as $element) {
            $element->lists = acym_loadObjectList('SELECT color, name FROM #__acym_list WHERE '.acym_secureDBColumn($column).' = '.intval($element->id));
        }
    }

    public function getAll(?string $key = null): array
    {
        $allMails = parent::getAll($key);

        return $this->decode($allMails);
    }

    public function getOneById(int $id, bool $needTranslatedSettings = false): ?object
    {
        $mail = $this->decode(parent::getOneById($id));

        if (!empty($mail)) {
            $tagsClass = new TagClass();
            $mail->tags = $tagsClass->getAllTagsByElementId(TagClass::TYPE_MAIL, intval($id));
        }

        if (isset($mail->access) && !is_array($mail->access)) $mail->access = explode(',', $mail->access);

        if (!empty($mail->parent_id) && $needTranslatedSettings) {
            $this->getTranslatedSettingsMail($mail);
        }

        return $mail;
    }

    private function getTranslatedSettingsMail(object $mail): void
    {
        $parentMailTranslation = acym_loadResult('SELECT translation FROM #__acym_mail WHERE id = '.intval($mail->parent_id));
        $parentMailTranslation = empty($parentMailTranslation) ? [] : json_decode($parentMailTranslation, true);

        $translationConfig = $this->config->get('sender_info_translation', '');
        $translationConfig = empty($translationConfig) ? [] : json_decode($translationConfig, true);

        if (!empty($parentMailTranslation[$mail->language])) {
            $senderTranslation = $parentMailTranslation[$mail->language];
        } elseif (!empty($translationConfig[$mail->language])) {
            $senderTranslation = $translationConfig[$mail->language];
            $senderTranslation['reply_to_email'] = $senderTranslation['replyto_email'];
            $senderTranslation['reply_to_name'] = $senderTranslation['replyto_name'];
        } else {
            return;
        }

        $mail->from_name = $senderTranslation['from_name'];
        $mail->from_email = $senderTranslation['from_email'];
        $mail->reply_to_name = $senderTranslation['reply_to_name'];
        $mail->reply_to_email = $senderTranslation['reply_to_email'];
    }

    public function getOneByName(string $name, bool $needTranslatedSettings = false, string $type = ''): ?object
    {
        $query = 'SELECT * FROM #__acym_mail WHERE `parent_id` IS NULL AND `name` = '.acym_escapeDB(acym_utf8Encode($name));
        if (!empty($type)) {
            $query .= ' AND `type` = '.acym_escapeDB($type);
        }

        $mail = acym_loadObject($query);

        if (empty($mail)) {
            return null;
        }

        $mail = $this->decode($mail);

        if (!empty($mail)) {
            $tagsClass = new TagClass();
            $mail->tags = $tagsClass->getAllTagsByElementId(TagClass::TYPE_MAIL, intval($mail->id));
        }

        if (!empty($mail->parent_id) && $needTranslatedSettings) {
            $this->getTranslatedSettingsMail($mail);
        }

        return $mail;
    }

    /**
     * Get mails depending on their type (standard, welcome, unsubscribe, notification)
     */
    public function getMailsByType(?string $typeMail, array $settings): array
    {
        if (empty($settings['key'])) {
            $settings['key'] = '';
        }
        if (empty($settings['offset'])) {
            $settings['offset'] = 0;
        }
        if (empty($settings['mailsPerPage'])) {
            $settings['mailsPerPage'] = 12;
        }
        $search = $settings['filters']['search'] ?? '';

        $query = 'SELECT * FROM #__acym_mail AS mail';
        $queryCount = 'SELECT count(*) FROM #__acym_mail AS mail';

        // Mail type filtering
        $filters = [];
        if (!empty($typeMail)) {
            $filters[] = 'mail.type = '.acym_escapeDB($typeMail);
        }

        // Search filter
        if (!empty($search)) {
            $filters[] = 'mail.name LIKE '.acym_escapeDB('%'.$search.'%');
        }

        if (!empty($filters)) {
            $query .= ' WHERE ('.implode(') AND (', $filters).')';
            $queryCount .= ' WHERE ('.implode(') AND (', $filters).')';
        }

        $query .= ' ORDER BY id DESC';

        $results['mails'] = $this->decode(acym_loadObjectList($query, $settings['key'], $settings['offset'], $settings['mailsPerPage']));
        $results['total'] = acym_loadResult($queryCount);

        return $results;
    }

    public function getAllListsWithCountSubscribersByMailIds(array $ids): array
    {
        acym_arrayToInteger($ids);
        if (empty($ids)) {
            return [];
        }

        $query = 'SELECT mailLists.list_id, mailLists.mail_id, list.*, COUNT(userLists.user_id) AS subscribers 
                    FROM #__acym_mail_has_list AS mailLists 
                    JOIN #__acym_list AS list ON mailLists.list_id = list.id
                    LEFT JOIN #__acym_user_has_list AS userLists 
                        JOIN #__acym_user AS acyuser ON userLists.user_id = acyuser.id
                        AND userLists.status = 1
                        AND acyuser.active = 1 ';

        if ($this->config->get('require_confirmation', 1) == 1) {
            $query .= ' AND acyuser.confirmed = 1 ';
        }

        $query .= 'ON list.id = userLists.list_id    
                    WHERE mailLists.mail_id IN ('.implode(',', $ids).')
                    GROUP BY mailLists.list_id, mailLists.mail_id';

        //This line if for guys with big database to not break the page
        acym_query('SET SQL_BIG_SELECTS=1');

        return acym_loadObjectList($query);
    }

    public function getAllListsByMailIds(array $ids): array
    {
        acym_arrayToInteger($ids);
        if (empty($ids)) {
            return [];
        }

        $query = 'SELECT mailLists.mail_id, list.name, list.color
                    FROM #__acym_mail_has_list AS mailLists 
                    JOIN #__acym_list AS list ON mailLists.list_id = list.id
                    WHERE mailLists.mail_id IN ('.implode(',', $ids).')';

        return acym_loadObjectList($query);
    }

    public function getAllListsByMailId(int $id): array
    {
        $mail = $this->getOneById($id);
        if (empty($mail)) {
            return [];
        }

        if (self::TYPE_WELCOME === $mail->type) {
            $query = 'SELECT * FROM #__acym_list WHERE welcome_id = '.intval($id);
        } elseif (self::TYPE_FOLLOWUP === $mail->type) {
            $query = 'SELECT list.* FROM #__acym_followup_has_mail AS followup_mail
                      JOIN #__acym_followup AS followup ON followup.id = followup_mail.followup_id AND followup_mail.mail_id = '.intval($id).'
                      JOIN #__acym_list AS list ON list.id = followup.list_id';
        } else {
            $query = 'SELECT list.*
                    FROM #__acym_mail_has_list AS mailLists
                    JOIN #__acym_mail AS mail ON (mailLists.mail_id = mail.id OR mailLists.mail_id = mail.parent_id) AND mail.id = '.intval($id).'
                    JOIN #__acym_list AS list ON mailLists.list_id = list.id';
        }

        return acym_loadObjectList($query, 'id');
    }

    public function getAllListsByMailIdAndUserId(int $mailId, int $userId): array
    {
        if (empty($mailId) || empty($userId)) {
            return [];
        }

        $query = 'SELECT list.* FROM #__acym_list AS list';
        $query .= ' JOIN #__acym_user_has_list AS userlist ON list.id = userlist.list_id AND userlist.user_id = '.intval($userId);
        $query .= ' JOIN #__acym_mail_has_list AS maillist ON maillist.list_id = list.id AND maillist.mail_id = '.intval($mailId);

        return acym_loadObjectList($query);
    }

    public function save(object $element): ?int
    {
        $mail = clone $element;

        if (isset($mail->tags)) {
            $tags = $mail->tags;
            unset($mail->tags);
        }

        if (empty($mail->id)) {
            $mail->creation_date = acym_date('now', 'Y-m-d H:i:s', false);
            if (empty($mail->creator_id)) $mail->creator_id = acym_currentUserId();
        }

        $mail = $this->encode($mail);

        // Clean autosave value
        $mail->autosave = null;


        // At this point $mail->thumbnail should be only a filename, so we don't want to override it with an empty string or an encoded image
        // But we need to reset the thumbnail sometimes by setting the thumbnail to null
        if (isset($mail->thumbnail) && ((empty($mail->thumbnail) && !is_null($mail->thumbnail)) || strpos($mail->thumbnail, 'data:image/png;base64') !== false)) {
            unset($mail->thumbnail);
        }

        if (!isset($mail->access)) {
            $mail->access = '';
        }

        foreach ($mail as $oneAttribute => $value) {
            if (empty($value) || in_array($oneAttribute, ['thumbnail', 'settings', 'mail_settings'])) {
                continue;
            }

            if ($oneAttribute === 'access' && is_array($mail->$oneAttribute)) {
                $value = ','.trim(implode(',', $mail->$oneAttribute), ',').',';
                $mail->$oneAttribute = $value;
            }

            if (is_array($value)) {
                $mail->$oneAttribute = json_encode($value);
            }

            if (in_array($oneAttribute, ['body', 'headers'])) {
                $mail->$oneAttribute = preg_replace('#<input[^>]*value="[^"]*"[^>]*>#Uis', '', $mail->$oneAttribute);
                $mail->$oneAttribute = preg_replace('#<script.*</script>#Uis', '', $mail->$oneAttribute);

                //Remove tinyMce content edit
                $mail->$oneAttribute = str_replace(' contenteditable="true"', '', $mail->$oneAttribute);
            } else {
                $mail->$oneAttribute = acym_stripTags($mail->$oneAttribute);
            }
        }

        $mailID = parent::save($mail);

        if (!empty($mailID) && isset($tags)) {
            $tagClass = new TagClass();
            $tagClass->setTags(TagClass::TYPE_MAIL, intval($mailID), $tags);
        }

        return $mailID;
    }

    public function autoSave(object $mail, string $language = 'main'): bool
    {
        if (empty($mail->id)) {
            return false;
        }

        $mail->autosave = str_replace(' contenteditable="true"', '', $mail->autosave);

        if (acym_isMultilingual() && $language !== 'main') {
            $translationId = $this->getTranslationId($mail->id, $language);
            if (empty($translationId)) {
                $parentCopy = $this->getOneById($mail->id);
                if (empty($parentCopy)) {
                    return false;
                }

                unset($parentCopy->id);
                $parentCopy->parent_id = $mail->id;
                $parentCopy->language = $language;
                $translationId = $this->save($parentCopy);
            }
            $mail->id = $translationId;
        }

        $mail = $this->encode($mail);

        return (bool)parent::save($mail);
    }

    public function delete(array $elements): int
    {
        if (empty($elements)) return 0;

        $this->deleteMediaFolder($elements);
        acym_arrayToInteger($elements);

        $translations = acym_loadResultArray('SELECT id FROM #__acym_mail WHERE parent_id IN ('.implode(',', $elements).')');
        $elements = array_merge($elements, $translations);

        $allThumbnailToDelete = acym_loadResultArray('SELECT DISTINCT thumbnail FROM #__acym_mail WHERE id IN ('.implode(',', $elements).')');

        if (!empty($translations)) {
            acym_query('UPDATE #__acym_mail SET `parent_id` = null WHERE `id` IN ('.implode(',', $translations).')');
        }

        $favoriteTemplate = (int)$this->config->get('favorite_template', 0);
        if (in_array($favoriteTemplate, $elements)) {
            $this->config->saveConfig(['favorite_template' => 0]);
        }

        acym_query('UPDATE #__acym_list SET welcome_id = null WHERE welcome_id IN ('.implode(',', $elements).')');
        acym_query('UPDATE #__acym_list SET unsubscribe_id = null WHERE unsubscribe_id IN ('.implode(',', $elements).')');
        acym_query('DELETE FROM #__acym_queue WHERE mail_id IN ('.implode(',', $elements).')');
        acym_query('DELETE FROM #__acym_mail_has_list WHERE mail_id IN ('.implode(',', $elements).')');
        acym_query('DELETE FROM #__acym_tag WHERE `type` = "mail" AND `id_element` IN ('.implode(',', $elements).')');
        acym_query('DELETE FROM #__acym_user_stat WHERE mail_id IN ('.implode(',', $elements).')');
        acym_query('DELETE FROM #__acym_url_click WHERE mail_id IN ('.implode(',', $elements).')');
        acym_query('DELETE FROM #__acym_mail_stat WHERE mail_id IN ('.implode(',', $elements).')');
        acym_query('DELETE FROM #__acym_followup_has_mail WHERE mail_id IN ('.implode(',', $elements).')');
        acym_query('DELETE FROM #__acym_mail_archive WHERE mail_id IN ('.implode(',', $elements).')');

        $return = parent::delete($elements);

        $this->deleteUnusedThumbnails($allThumbnailToDelete);

        return $return;
    }

    public function getFavoriteTemplateId(): int
    {
        $favoriteTemplate = (int)$this->config->get('favorite_template', 0);
        if (empty($favoriteTemplate)) {
            return 0;
        }

        $exists = acym_loadResult('SELECT `id` FROM #__acym_mail WHERE `id` = '.intval($favoriteTemplate));
        if (empty($exists)) {
            $this->config->saveConfig(['favorite_template' => 0]);

            return 0;
        }

        return $favoriteTemplate;
    }

    public function deleteMediaFolder(array $elements): void
    {
        if (empty($elements)) {
            return;
        }

        acym_arrayToInteger($elements);
        $results = acym_loadResultArray('SELECT mail_settings FROM #__acym_mail WHERE mail_settings IS NOT NULL AND id IN ('.implode(',', $elements).')');

        foreach ($results as $template) {
            $settings = json_decode($template, true);

            if (empty($settings['media_folder']) || !file_exists(ACYM_TEMPLATE.$settings['media_folder'])) {
                continue;
            }
            acym_deleteFolder(ACYM_TEMPLATE.$settings['media_folder']);
        }
    }

    public function deleteUnusedThumbnails(array $thumbnails): void
    {
        if (empty($thumbnails)) {
            return;
        }

        $escapedThumbnails = array_map('acym_escapeDB', $thumbnails);

        $stillUsedThumbnails = acym_loadResultArray('SELECT thumbnail FROM #__acym_mail WHERE thumbnail IN ('.implode(',', $escapedThumbnails).')');
        $thumbnailToDelete = array_diff($thumbnails, $stillUsedThumbnails);
        foreach ($thumbnailToDelete as $one) {
            if (!empty($one) && file_exists(ACYM_UPLOAD_FOLDER_THUMBNAIL.$one)) {
                acym_deleteFile(ACYM_UPLOAD_FOLDER_THUMBNAIL.$one);
            }
        }
    }

    // Delete one attachment from a newsletter
    public function deleteOneAttachment(int $mailId, int $idAttachment): bool
    {
        if (empty($mailId)) {
            return false;
        }

        $mail = $this->getOneById($mailId);

        $attachments = $mail->attachments;
        if (empty($attachments)) {
            return false;
        }
        $decodedAttach = json_decode($attachments, true);
        unset($decodedAttach[$idAttachment]);
        $newAttachments = [];
        if (!empty($decodedAttach)) {
            foreach ($decodedAttach as $oneAttach) {
                $newAttachments[] = $oneAttach;
            }
        }
        $attachDb = json_encode($newAttachments);

        return (bool)acym_query('UPDATE #__acym_mail SET attachments = '.acym_escapeDB($attachDb).' WHERE id = '.intval($mailId).' OR parent_id = '.intval($mailId));
    }

    public function createTemplateFile(int $id): string
    {
        if (empty($id)) {
            return '';
        }

        $template = $this->getOneById($id);
        if (empty($template->id)) {
            return '';
        }

        $css = $this->buildCSS($template->stylesheet);
        if (empty($css)) {
            return '';
        }

        acym_createDir(ACYM_TEMPLATE.'css');

        $cssfile = ACYM_TEMPLATE.'css'.DS.'template_'.$id.'.css';
        if (acym_writeFile($cssfile, $css)) {
            return $cssfile;
        } else {
            acym_enqueueMessage('Could not create the file '.$cssfile, 'error');

            return '';
        }
    }

    public function buildCSS(?string $stylesheet): string
    {
        if (empty($stylesheet)) {
            return '';
        }

        $inline = '';

        if (preg_match_all('#@import[^;]*;#is', $stylesheet, $results)) {
            foreach ($results[0] as $oneResult) {
                //We add the @import CSS at the very beginning for the CSS stylesheet otherwise it does not work
                $inline .= trim($oneResult)."\n";
                //We also remove it from the stylesheet to avoid having a duplicate.
                $stylesheet = str_replace($oneResult, '', $stylesheet);
            }
        }

        $inline .= $stylesheet;

        return $inline;
    }

    public function doupload(): bool
    {
        $zipFilePath = $this->uploadTemplate();
        if (empty($zipFilePath)) {
            return false;
        }

        $templateFolder = $this->extractTemplate($zipFilePath);
        if (empty($templateFolder)) {
            return false;
        }

        if (!$this->installExtractedTemplate($templateFolder)) {
            return false;
        }

        return true;
    }

    private function uploadTemplate(): ?string
    {
        $importFile = acym_getVar('file', 'uploadedfile', '', 'files');

        $fileError = $importFile['error'];
        if ($fileError > 0) {
            switch ($fileError) {
                case 1:
                    acym_enqueueMessage(acym_translation('ACYM_FILE_UPLOAD_ERROR_1'), 'error');

                    return null;
                case 2:
                    acym_enqueueMessage(acym_translation('ACYM_FILE_UPLOAD_ERROR_2'), 'error');

                    return null;
                case 3:
                    acym_enqueueMessage(acym_translation('ACYM_FILE_UPLOAD_ERROR_3'), 'error');

                    return null;
                case 4:
                    acym_enqueueMessage(acym_translation('ACYM_FILE_UPLOAD_ERROR_4'), 'error');

                    return null;
                default:
                    acym_enqueueMessage(acym_translationSprintf('ACYM_FILE_UPLOAD_ERROR_5', $fileError), 'error');

                    return null;
            }
        }

        if (empty($importFile['name'])) {
            acym_enqueueMessage(acym_translation('ACYM_BROWSE_FILE'), 'error');

            return null;
        }

        $uploadPath = acym_cleanPath(ACYM_ROOT.ACYM_MEDIA_FOLDER.'templates');

        if (!acym_isWritable($uploadPath)) {
            acym_chmod($uploadPath, 0755);
            if (!acym_isWritable($uploadPath)) {
                acym_enqueueMessage(acym_translationSprintf('ACYM_WRITABLE_FOLDER', $uploadPath), 'warning');
            }
        }

        if (!(bool)ini_get('file_uploads')) {
            acym_enqueueMessage(acym_translationSprintf('ACYM_FILE_UPLOAD_ERROR_6'), 'error');

            return null;
        }

        if (!extension_loaded('zlib')) {
            acym_raiseError(500, acym_translation('ACYM_MISSING_ZLIB'));

            return null;
        }

        $filename = strtolower(acym_makeSafeFile($importFile['name']));
        $extension = strtolower(substr($filename, strrpos($filename, '.') + 1));

        $allowedFileType = true;
        if ($extension !== 'zip') {
            $allowedFileType = false;
        } elseif (!in_array($importFile['type'], ['application/zip', 'application/x-zip-compressed'])) {
            $allowedFileType = false;
        } elseif (function_exists('mime_content_type') && !in_array(mime_content_type($importFile['tmp_name']), ['application/zip', 'application/x-zip-compressed'])) {
            $allowedFileType = false;
        }

        if (!$allowedFileType) {
            acym_enqueueMessage(acym_translationSprintf('ACYM_ACCEPTED_TYPE', preg_replace('/[^a-z0-9]/i', '', $extension), 'zip'), 'error');

            return null;
        }

        if (class_exists('ZipArchive')) {
            $zip = new \ZipArchive();
            if (filesize($importFile['tmp_name']) > self::MAX_ALLOWED_TEMPLATE_SIZE || !$zip->open($importFile['tmp_name']) || $zip->count() > self::MAX_ALLOWED_TEMPLATE_FILES) {
                acym_enqueueMessage(acym_translation('ACYM_UPLOADED_ARCHIVE_NOT_ALLOWED'), 'error');

                return null;
            }

            $zip->close();
        }

        $tmpPath = acym_getCMSConfig('tmp_path', ACYM_MEDIA.'tmp'.DS);
        $zipFilePath = acym_cleanPath($tmpPath.DS.$filename);

        $uploaded = acym_uploadFile($importFile['tmp_name'], $zipFilePath);
        if (!$uploaded) {
            acym_enqueueMessage(acym_translationSprintf('ACYM_FILE_UPLOAD_ERROR_7', $importFile['tmp_name'], $zipFilePath), 'error');

            return null;
        }

        return $zipFilePath;
    }

    private function extractTemplate(string $zipFilePath, bool $deleteZip = true): ?string
    {
        $extractdir = acym_cleanPath(dirname($zipFilePath).DS.uniqid().uniqid().uniqid().'_template');

        $result = acym_extractArchive($zipFilePath, $extractdir);

        if (!$result) {
            acym_enqueueMessage(acym_translationSprintf('ACYM_FILE_UPLOAD_ERROR_9', $zipFilePath, $extractdir), 'error');

            return null;
        }

        if ($deleteZip) {
            acym_deleteFile($zipFilePath);
        }

        $allFiles = acym_getFiles($extractdir, '.', true, true, [], []);
        foreach ($allFiles as $oneFile) {
            if (function_exists('mime_content_type')) {
                $fileType = mime_content_type($oneFile);
                if (in_array($fileType, self::ALLOWED_TEMPLATE_FILE_TYPES) && preg_match('#\.(jpg|gif|png|jpeg|ico|bmp|html|htm|css|webp)$#i', $oneFile)) {
                    continue;
                }
            } elseif (preg_match('#\.(jpg|gif|png|jpeg|ico|bmp|html|htm|css|webp)$#i', $oneFile)) {
                continue;
            }

            if (acym_deleteFile($oneFile)) {
                acym_enqueueMessage(acym_translationSprintf('ACYM_FILE_UPLOAD_ERROR_8', $oneFile), 'warning');
            }
        }

        return $extractdir;
    }

    public function installExtractedTemplate(string $templateFolder, bool $deleteFolder = true): bool
    {
        if ($this->detectTemplates($templateFolder)) {
            $messages = $this->templateNames;
            array_unshift($messages, acym_translationSprintf('ACYM_TEMPLATES_INSTALL', count($this->templateNames)));
            acym_enqueueMessage($messages);
            if ($deleteFolder && is_dir($templateFolder)) {
                acym_deleteFolder($templateFolder);
            }

            return true;
        }

        acym_enqueueMessage(acym_translationSprintf('ACYM_FILE_UPLOAD_ERROR_10'), 'error');
        if ($deleteFolder && is_dir($templateFolder)) {
            acym_deleteFolder($templateFolder);
        }

        return false;
    }

    public function detectTemplates(string $folder): bool
    {
        $allFiles = acym_getFiles($folder);
        if (!empty($allFiles)) {
            // Search and install template.html file first
            $keyTmpl = array_search('template.html', $allFiles);
            if ($keyTmpl !== false) {
                if ($this->installTemplate($folder.DS.$allFiles[$keyTmpl])) {
                    return true;
                }
            }
            // Try to install first html file found
            foreach ($allFiles as $oneFile) {
                if (preg_match('#^.*(html|htm)$#i', $oneFile)) {
                    if ($this->installTemplate($folder.DS.$oneFile)) {
                        return true;
                    }
                }
            }
        }

        $status = false;
        $allFolders = acym_getFolders($folder);
        if (!empty($allFolders)) {
            foreach ($allFolders as $oneFolder) {
                $status = $this->detectTemplates($folder.DS.$oneFolder) || $status;
            }
        }

        return $status;
    }

    private function installTemplate(string $filepath): bool
    {
        $fileContent = acym_fileGetContent($filepath);

        $newTemplate = new \stdClass();

        if (strpos($filepath, '_template') === false) {
            $newTemplate->name = basename(dirname($filepath));
        } else {
            $newTemplate->name = basename($filepath);
            $newTemplate->name = substr($newTemplate->name, 0, strrpos($newTemplate->name, '.'));
        }

        $newTemplate->name = trim(preg_replace('#[^a-z0-9]#i', ' ', $newTemplate->name));

        if (preg_match('#< *title[^>]*>(.*)< */ *title *>#Uis', $fileContent, $results) && !empty($results[1])) $newTemplate->name = $results[1];

        if (preg_match('#< *meta *name="fromname" *content="([^"]*)"#Uis', $fileContent, $results) && !empty($results[1])) $newTemplate->fromname = $results[1];
        if (preg_match('#< *meta *name="fromemail" *content="([^"]*)"#Uis', $fileContent, $results) && !empty($results[1])) $newTemplate->fromemail = $results[1];
        if (preg_match('#< *meta *name="replyname" *content="([^"]*)"#Uis', $fileContent, $results) && !empty($results[1])) $newTemplate->replyname = $results[1];
        if (preg_match('#< *meta *name="replyemail" *content="([^"]*)"#Uis', $fileContent, $results) && !empty($results[1])) $newTemplate->replyemail = $results[1];
        if (preg_match('#< *meta *name="subject" *content="([^"]*)"#Uis', $fileContent, $results) && !empty($results[1])) $newTemplate->subject = $results[1];
        if (preg_match('#< *meta *name="settings" *content="([^"]*)"#Uis', $fileContent, $results) && !empty($results[1])) {
            $newTemplate->settings = htmlspecialchars_decode($results[1]);
        }

        // Block Editor document written by ExportHelper::exportTemplate(), base64 encoded
        $blocksJson = '';
        if (preg_match('#< *meta *name="blocksJson" *content="([^"]*)"#Uis', $fileContent, $results) && !empty($results[1])) {
            $decoded = base64_decode($results[1], true);
            if ($decoded !== false && json_decode($decoded) !== null) {
                $blocksJson = $decoded;
            }
        }

        $newFolder = preg_replace('#[^a-z0-9]#i', '_', strtolower($newTemplate->name));
        $newTemplateFolder = $newFolder;
        $i = 1;
        while (is_dir(ACYM_TEMPLATE.$newTemplateFolder)) {
            $newTemplateFolder = $newFolder.'_'.$i;
            $i++;
        }
        // Encoded here: save() leaves mail_settings as is, and every reader json_decodes it (delete() for the media folder)
        $mailSettings = ['media_folder' => $newTemplateFolder];
        if ($blocksJson !== '') {
            // Same rewrite as the body's src="images/..." below, the document points to the copied images
            $mailSettings['blocksJson'] = str_replace('"images/', '"'.ACYM_TEMPLATE_URL.$newTemplateFolder.'/images/', $blocksJson);
        }
        $newTemplate->mail_settings = json_encode($mailSettings);

        $moveResult = acym_copyFolder(dirname($filepath), ACYM_TEMPLATE.$newTemplateFolder);
        if ($moveResult !== true) {
            acym_display([acym_translationSprintf('ACYM_ERROR_COPYING_FOLDER_TO', dirname($filepath), ACYM_TEMPLATE.$newTemplateFolder), $moveResult], 'error');

            return false;
        }

        if (!file_exists(ACYM_TEMPLATE.$newTemplateFolder.DS.'index.html')) {
            $indexFile = '<html><body bgcolor="#FFFFFF"></body></html>';
            acym_writeFile(ACYM_TEMPLATE.$newTemplateFolder.DS.'index.html', $indexFile);
        }

        $fileContent = str_replace(
            [
                'src="./',
                'src="../',
                'src="images/',
                'url("images/',
                'url(&quot;images/',
            ],
            [
                'src="'.ACYM_TEMPLATE_URL.$newTemplateFolder.'/',
                'src="'.ACYM_TEMPLATE_URL,
                'src="'.ACYM_TEMPLATE_URL.$newTemplateFolder.'/images/',
                'url("'.ACYM_TEMPLATE_URL.$newTemplateFolder.'/images/',
                'url(&quot;'.ACYM_TEMPLATE_URL.$newTemplateFolder.'/images/',
            ],
            $fileContent
        );

        $fileContent = preg_replace('#(src|background)[ ]*=[ ]*\"(?!(https?://|/))(?:\.\./|\./)?#', '$1="'.ACYM_TEMPLATE_URL.$newTemplateFolder.'/', $fileContent);

        if (preg_match('#< *body[^>]*>(.*)< */ *body *>#Uis', $fileContent, $results)) {
            $newTemplate->body = $results[1];
        } else {
            $newTemplate->body = $fileContent;
        }

        $newTemplate->stylesheet = '';
        if (preg_match_all('#< *style[^>]*>(.*)< */ *style *>#Uis', $fileContent, $results)) {
            $newTemplate->stylesheet .= preg_replace('#(<!--|-->)#s', '', implode("\n", $results[1]));
        }
        $cssFiles = [];
        $cssFiles[ACYM_TEMPLATE.$newTemplateFolder] = acym_getFiles(ACYM_TEMPLATE.$newTemplateFolder, '\.css$');
        $subFolders = acym_getFolders(ACYM_TEMPLATE.$newTemplateFolder);
        foreach ($subFolders as $oneFolder) {
            $cssFiles[ACYM_TEMPLATE.$newTemplateFolder.DS.$oneFolder] = acym_getFiles(ACYM_TEMPLATE.$newTemplateFolder.DS.$oneFolder, '\.css$');
        }

        foreach ($cssFiles as $cssFolder => $cssFile) {
            if (empty($cssFile)) continue;
            $newTemplate->stylesheet .= "\n".acym_fileGetContent($cssFolder.DS.reset($cssFile));
        }

        if (!empty($newTemplate->stylesheet)) {
            if (preg_match('#body *\{[^\}]*background-color:([^;\}]*)[;\}]#Uis', $newTemplate->stylesheet, $backgroundresults)) {
                $newTemplate->stylesheet = preg_replace('#(body *\{[^\}]*)background-color:[^;\}]*[;\}]#Uis', '$1', $newTemplate->stylesheet);
            }

            $quickstyle = [
                'tag_h1' => 'h1',
                'tag_h2' => 'h2',
                'tag_h3' => 'h3',
                'tag_h4' => 'h4',
                'tag_h5' => 'h5',
                'tag_h6' => 'h6',
                'tag_a' => 'a',
                'tag_ul' => 'ul',
                'tag_li' => 'li',
                'acym_unsub' => '\.acym_unsub',
                'acym_online' => '\.acym_online',
                'acym_title' => '\.acym_title',
                'acym_content' => '\.acym_content',
                'acym_readmore' => '\.acym_readmore',
            ];
            foreach ($quickstyle as $styledb => $oneStyle) {
                if (preg_match('#[^a-z\. ,] *'.$oneStyle.' *{([^}]*)}#Uis', $newTemplate->stylesheet, $quickstyleresults)) {
                    $newTemplate->stylesheet = str_replace($quickstyleresults[0], '', $newTemplate->stylesheet);
                }
            }
        }

        $foldersForPicts = [$newTemplateFolder];
        $otherFolders = acym_getFolders(ACYM_TEMPLATE.$newTemplateFolder);
        foreach ($otherFolders as $oneFold) {
            $foldersForPicts[] = $newTemplateFolder.DS.$oneFold;
        }
        $allPictures = [];
        foreach ($foldersForPicts as $oneFolder) {
            $allPictures[$oneFolder] = acym_getFiles(ACYM_TEMPLATE.$oneFolder);
        }

        $uploadsFolder = ACYM_UPLOAD_FOLDER_THUMBNAIL;

        $thumbNb = intval($this->config->get('numberThumbnail', 2));

        foreach ($allPictures as $folder => $pictfolders) {
            foreach ($pictfolders as $onePict) {
                if (!preg_match('#\.(jpg|gif|png|jpeg|ico|bmp)$#i', $onePict)) continue;
                if (preg_match('#(thumbnail|screenshot|muestra)#i', $onePict)) {
                    $thumbNb++;
                    $newNamePict = 'thumbnail_'.$thumbNb.'.png';
                    copy(ACYM_TEMPLATE.str_replace(DS, '/', $folder).'/'.$onePict, $uploadsFolder.$newNamePict);
                    $newTemplate->thumbnail = $newNamePict;
                }
            }
        }

        $this->config->saveConfig(['numberThumbnail' => $thumbNb]);

        $newTemplate->drag_editor = strpos($newTemplate->body, 'acym__wysid__template__content') !== false ? 1 : 0;
        $newTemplate->type = self::TYPE_TEMPLATE;
        $newTemplate->creation_date = acym_date('now', 'Y-m-d H:i:s', false);

        $this->save($newTemplate);

        $this->templateNames[] = $newTemplate->name;

        return true;
    }

    public function sendAutomation(int $mailId, array $userIds, string $sendingDate, array $automationAdmin = [])
    {
        if (empty($mailId)) {
            return acym_translationSprintf('ACYM_EMAILS_ADDED_QUEUE', 0);
        }

        if (empty($sendingDate)) {
            return acym_translation('ACYM_WRONG_DATE');
        }

        if (empty($userIds)) {
            return acym_translation('ACYM_USER_NOT_FOUND');
        }

        acym_arrayToInteger($userIds);

        $nbSent = $this->sendNotification($mailId, $userIds, $automationAdmin);
        if (!is_null($nbSent)) {
            return $nbSent;
        }

        $result = acym_query(
            'INSERT IGNORE INTO #__acym_queue (`mail_id`, `user_id`, `sending_date`) 
                SELECT '.intval($mailId).', user.id, '.acym_escapeDB($sendingDate).' 
                FROM #__acym_user AS user 
                WHERE user.active = 1 AND user.id IN ('.implode(',', $userIds).')'
        );

        if ($result === 0) {
            return acym_translation('ACYM_CAMPAIGN_ALREADY_QUEUED');
        }

        $mailStatClass = new MailStatClass();
        $mailStat = $mailStatClass->getOneRowByMailId($mailId);

        $newMailStat = new \stdClass();
        $newMailStat->mail_id = intval($mailId);
        $newMailStat->total_subscribers = intval($result);
        if (empty($mailStat)) {
            $newMailStat->send_date = $sendingDate;
        }

        $mailStatClass->save($newMailStat);

        return $result;
    }

    private function sendNotification(int $mailId, array $userIds, array $automationAdmin): ?int
    {
        if (empty($automationAdmin['user_id'])) {
            return null;
        }

        $userClass = new UserClass();
        $mail = $this->getOneById($mailId);
        $user = $userClass->getOneById($automationAdmin['user_id']);

        if (empty($mail) || empty($user)) {
            return 0;
        }

        // Get the current user values
        $mailerHelper = new MailerHelper();
        $pluginHelper = new PluginHelper();
        $extractedTags = $pluginHelper->extractTags($mail, 'subscriber');

        $isNotification = false;
        foreach ($extractedTags as $dtext => $oneTag) {
            if (empty($oneTag->info) || $oneTag->info !== 'current') {
                continue;
            }

            $isNotification = true;

            if (!empty($user->{$oneTag->id})) {
                $mailerHelper->addParam(str_replace(['{', '}'], '', $dtext), $user->{$oneTag->id});
            }
        }

        if (!$isNotification) {
            if (isset($automationAdmin['automationAdmin']) && $automationAdmin['automationAdmin']) {
                return 0;
            } else {
                return null;
            }
        }

        $userFields = $userClass->getAllUserFields($user);
        foreach ($userFields as $map => $value) {
            $mailerHelper->addParam('subscriber:'.$map.'|info:current', $value);
            // Might not be used anymore
            $mailerHelper->addParam('user:'.$map, $value);
        }

        $emailsSent = 0;
        foreach ($userIds as $userId) {
            if ($mailerHelper->sendOne($mail->id, $userId)) {
                $emailsSent++;
            }
        }

        return $emailsSent;
    }

    public function encode($mails = [])
    {
        $isArray = true;
        if (!is_array($mails)) {
            $mails = [$mails];

            $isArray = false;
        }

        $encodedMails = array_map([$this, 'removePoweredByAcyMailing'], $mails);

        $encodedMails = array_map([$this, 'utf8Encode'], $encodedMails);

        return $isArray ? $encodedMails : $encodedMails[0];
    }

    public function decode($mails = [])
    {
        if (is_null($mails)) {
            return null;
        }

        $isArray = true;
        if (!is_array($mails)) {
            $mails = [$mails];

            $isArray = false;
        }

        $decodedMails = array_map([$this, 'utf8Decode'], $mails);

        $decodedMails = array_map([$this, 'addPoweredByAcyMailing'], $decodedMails);

        foreach ($decodedMails as $i => $oneMail) {
            if (!isset($oneMail->access) || is_array($oneMail->access)) continue;
            $decodedMails[$i]->access = empty($oneMail->access) ? '' : explode(',', $oneMail->access);
        }

        return $isArray ? $decodedMails : $decodedMails[0];
    }

    /**
     * Decode one mail from UTF8. (decode only attributes defined in $fieldsToDecode)
     */
    protected function utf8Decode($mail)
    {
        if (!empty($mail)) {
            foreach (self::FIELDS_ENCODING as $oneField) {
                if (in_array($oneField, $this->exceptKeysDecode)) {
                    continue;
                }

                if (is_array($mail)) {
                    if (empty($mail[$oneField])) continue;
                    $value = &$mail[$oneField];
                } else {
                    if (empty($mail->$oneField)) continue;
                    $value = &$mail->$oneField;
                }

                $value = acym_utf8Decode($value);
            }
        }

        return $mail;
    }

    private function addPoweredByAcyMailing(object $mail): object
    {
        if (empty($mail->body)) {
            return $mail;
        }

        //If we don't display the powered by we remove it
        if ($this->config->get('display_built_by', 0) != 1) {
            if (strpos($mail->body, 'acym__powered_by_acymailing') !== false) {
                $mailBodyDom = new \DOMDocument();
                @$mailBodyDom->loadHTML('<?xml encoding="utf-8" ?>'.$mail->body);
                $tables = $mailBodyDom->getElementsByTagName('table');
                foreach ($tables as $table) {
                    if ($table->getAttribute('id') != 'acym__powered_by_acymailing') continue;
                    $table->parentNode->removeChild($table);
                    break;
                }
                $mail->body = $mailBodyDom->saveHTML();
            }

            return $mail;
        }

        if (strpos($mail->body, 'acym__powered_by_acymailing') !== false) {
            return $mail;
        }

        $isWysidEditor = strpos($mail->body, 'acym__wysid__template') !== false;
        $urlPoweredByImage = ACYM_IMAGES.'editor/poweredby_black.png';

        if (!$isWysidEditor) {
            $poweredByHTML = '<p id="acym__powered_by_acymailing">';
            $poweredByHTML .= '<a href="'.ACYM_ACYMAILING_WEBSITE.'?utm_campaign=powered_by_v7&utm_source=acymailing_plugin&utm_medium=built_with_footer" target="blank">';
            $poweredByHTML .= '<img alt="Email built with AcyMailing" height="40" width="199" style="height: 40px; width:199px; max-width: 100%; height: auto; box-sizing: border-box; padding: 0 5px; display: block; margin-left: auto; margin-right: auto;" src="'.$urlPoweredByImage.'"/>';
            $poweredByHTML .= '</a></p>';

            $mail->body = $mail->body.$poweredByHTML;
        } else {
            $poweredByWYSID = '<table id="acym__powered_by_acymailing" class="row" bgcolor="#ffffff" style="background-color: transparent" cellpadding="0" cellspacing="0" border="0">
    <tbody bgcolor style="background-color: inherit;">
        <tr>
            <th class="small-12 medium-12 large-12 columns" valign="top" style="height: auto;">
                <table border="0" cellpadding="0" cellspacing="0"
                    style="min-height: 0px; display: table; height: auto;">
                    <tbody style="min-height: 0px; display: table-row-group;">
                        <tr
                            style="position: relative; top: inherit; left: inherit; right: inherit; bottom: inherit; height: auto;">
                            <td class="large-12">
                                <div style="position: relative;">
                                    <p style="word-break: break-word; text-align: center;">
                                    <a href="'.ACYM_ACYMAILING_WEBSITE.'?utm_campaign=powered_by_v7&utm_source=acymailing_plugin&utm_medium=built_with_footer" target="_blank">
                                        <img src="'.$urlPoweredByImage.'"
                                            title="poweredby" alt="Email built with AcyMailing"
                                            style="height: 40px; width:199px; max-width: 100%; height: auto; box-sizing: border-box; padding: 0px 5px; display: inline-block; margin-left: auto; margin-right: auto;"
                                            height="40" width="199">
                                    </a>
                                    </p>
                                </div>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </th>
        </tr>
    </tbody>
</table>';

            $mailBodyDom = new \DOMDocument();
            //Some inserted content add specific tags that shows warnings
            @$mailBodyDom->loadHTML('<?xml encoding="utf-8" ?>'.$mail->body);

            $htmlToAddDom = new \DOMDocument();
            @$htmlToAddDom->loadHTML('<?xml encoding="utf-8" ?>'.$poweredByWYSID);
            $tableToAdd = $htmlToAddDom->getElementById('acym__powered_by_acymailing');

            $tds = $mailBodyDom->getElementsByTagName('td');
            foreach ($tds as $td) {
                $classes = explode(' ', $td->getAttribute('class'));
                if (!in_array('acym__wysid__row', $classes)) continue;
                if (!empty($tableToAdd)) $td->appendChild($mailBodyDom->importNode($tableToAdd, true));
                break;
            }
            $mail->body = $mailBodyDom->saveHTML();
        }

        return $mail;
    }

    protected function removePoweredByAcyMailing(object $mail): object
    {
        if (empty($mail->body) || strpos($mail->body, 'acym__wysid__template') !== false) {
            return $mail;
        }

        $regexPoweredByAcyMailing = '#<p id="acym__powered_by_acymailing.*<\/p>#U';

        $mail->body = preg_replace($regexPoweredByAcyMailing, '', $mail->body);

        return $mail;
    }

    /**
     * Encode one mail in UTF8 for handling specific characters as emoji. (encode only attributes defined in $fieldsToEncode)
     *
     * @param $mail
     *
     * @return mixed
     */
    protected function utf8Encode($mail)
    {
        if (!empty($mail)) {
            foreach (self::FIELDS_ENCODING as $oneField) {
                if (is_array($mail)) {
                    if (empty($mail[$oneField])) continue;
                    $value = &$mail[$oneField];
                } else {
                    if (empty($mail->$oneField)) continue;
                    $value = &$mail->$oneField;
                }

                $value = acym_utf8Encode($value);
            }
        }

        return $mail;
    }

    public function getTranslationId(int $parentId, string $langCode): int
    {
        return (int)acym_loadResult(
            'SELECT `id` 
            FROM #__acym_mail 
            WHERE `parent_id` = '.intval($parentId).' 
                AND `language` = '.acym_escapeDB($langCode)
        );
    }

    public function getTranslationsById(int $mailId, bool $full = false, bool $includeParent = false)
    {
        $data = $full ? '*' : '`language`, `subject`, `preheader`, `body`, `autosave`';
        $where = $includeParent ? ' OR `id` = '.intval($mailId) : '';

        return $this->decode(
            acym_loadObjectList(
                'SELECT '.$data.' 
                FROM #__acym_mail 
                WHERE `parent_id` = '.intval($mailId).$where,
                'language'
            )
        );
    }

    public function deleteByTranslationLang(array $languageCodes): void
    {
        if (empty($languageCodes)) {
            return;
        }

        foreach ($languageCodes as $key => $oneLangCode) {
            $languageCodes[$key] = acym_escapeDB($oneLangCode);
        }

        $this->delete(
            acym_loadResultArray(
                'SELECT `id` 
                FROM #__acym_mail 
                WHERE `parent_id` IS NOT NULL 
                    AND `language` IN ('.implode(', ', $languageCodes).')'
            )
        );
    }

    /**
     * Get all multilingual mails linked to a parent mail, also get the parent mail
     */
    public function getMultilingualMails(int $parentId): array
    {
        $mails = $this->decode(
            acym_loadObjectList(
                'SELECT * FROM #__acym_mail WHERE parent_id = '.intval($parentId).' OR id = '.intval($parentId),
                'language'
            )
        );

        return $this->translateMailSettings($mails);
    }

    private function translateMailSettings(array $mails): array
    {
        if (empty($mails)) {
            return $mails;
        }

        $defaultLanguage = $this->config->get('multilingual_default');

        if (empty($mails[$defaultLanguage])) {
            $firstMail = reset($mails);
            if (empty($firstMail) || empty($firstMail->parent_id)) {
                return $mails;
            }
            $mainMail = $this->getOneById($firstMail->parent_id);
        } else {
            $mainMail = $mails[$defaultLanguage];
        }

        if (!empty($mainMail->translation)) {
            $translation = json_decode($mainMail->translation, true);

            foreach ($mails as $lang => $mail) {
                if (empty($mail->parent_id) || empty($translation[$lang])) {
                    continue;
                }

                if (!empty($translation[$lang]['from_name'])) $mail->from_name = $translation[$lang]['from_name'];
                if (!empty($translation[$lang]['from_email'])) $mail->from_email = $translation[$lang]['from_email'];
                if (!empty($translation[$lang]['reply_to_name'])) $mail->reply_to_name = $translation[$lang]['reply_to_name'];
                if (!empty($translation[$lang]['reply_to_email'])) $mail->reply_to_email = $translation[$lang]['reply_to_email'];
            }
        }

        return $mails;
    }

    public function getMailAttachments(int $mailId)
    {
        return acym_loadResult('SELECT attachments FROM #__acym_mail WHERE id = '.intval($mailId));
    }

    public function isTransactionalMail(object $mail): bool
    {
        return $mail->type !== self::TYPE_STANDARD;
    }

    public function isOneTimeMail(object $mail): bool
    {
        return in_array(
            $mail->type,
            [
                self::TYPE_NOTIFICATION,
                self::TYPE_OVERRIDE,
                self::TYPE_WELCOME,
                self::TYPE_UNSUBSCRIBE,
                self::TYPE_TEMPLATE,
            ]
        );
    }

    public function getAutomaticMailIds(array $mailIds): array
    {
        acym_arrayToInteger($mailIds);

        $query = 'SELECT DISTINCT campaign2.mail_id 
                  FROM #__acym_campaign AS campaign1 
                  JOIN #__acym_campaign AS campaign2 ON campaign1.id = campaign2.parent_id 
                  WHERE campaign1.mail_id IN ('.implode(',', $mailIds).')';
        $generatedMailIds = acym_loadResultArray($query);

        if (empty($generatedMailIds)) return [];

        acym_arrayToInteger($generatedMailIds);

        return $generatedMailIds;
    }

    public function getMultilingualMailIds(array $mailIds): array
    {
        acym_arrayToInteger($mailIds);

        $query = 'SELECT DISTINCT mail2.id 
                  FROM #__acym_mail AS mail1 
                  JOIN #__acym_mail AS mail2 ON mail1.id = mail2.parent_id 
                  WHERE mail1.id IN ('.implode(',', $mailIds).')';

        $multipleMailIds = acym_loadResultArray($query);

        if (empty($multipleMailIds)) return [];

        acym_arrayToInteger($multipleMailIds);

        return $multipleMailIds;
    }

    public function duplicateMail(int $mailId, ?string $type = null): ?object
    {
        $mail = $this->getOneById($mailId);

        if (empty($mail)) {
            return null;
        }

        $newMail = new \stdClass();
        $newMail->name = $mail->name.'_copy';
        $newMail->thumbnail = '';
        $newMail->type = empty($type) ? $mail->type : $type;
        $newMail->drag_editor = $mail->drag_editor;
        $newMail->body = $mail->body;
        $newMail->subject = $mail->subject;
        $newMail->from_name = $mail->from_name;
        $newMail->from_email = $mail->from_email;
        $newMail->reply_to_name = $mail->reply_to_name;
        $newMail->reply_to_email = $mail->reply_to_email;
        $newMail->bcc = $mail->bcc;
        $newMail->settings = $mail->settings;
        $mailSettings = json_decode((string)($mail->mail_settings ?? ''), true);
        if (!is_array($mailSettings)) {
            $mailSettings = [];
        }
        unset($mailSettings['media_folder']);
        $newMail->mail_settings = empty($mailSettings) ? null : json_encode($mailSettings);
        $newMail->stylesheet = $mail->stylesheet;
        $newMail->attachments = $mail->attachments;
        $newMail->headers = $mail->headers;
        $newMail->preheader = $mail->preheader;

        $newMail->id = $this->save($newMail);

        return $newMail;
    }

    public function getTemplatesForMailboxAction(): array
    {
        return $this->decode(
            acym_loadObjectList(
                'SELECT `id`, `name` 
                FROM #__acym_mail 
                WHERE `type` = '.acym_escapeDB(self::TYPE_TEMPLATE).' 
                    AND `body` LIKE '.acym_escapeDB('%'.acym_utf8Encode('{emailcontent}').'%')
            )
        );
    }

    public function hasUserAccess(int $mailId, bool $write = false, ?int $userId = null): bool
    {
        $userId = $userId ?? acym_currentUserId();
        if (empty($userId)) {
            return false;
        }

        $mail = acym_loadObject('SELECT `creator_id`, `type`, `access` FROM #__acym_mail WHERE id = '.intval($mailId));
        if (empty($mail)) {
            return false;
        }

        if (acym_isAdmin()) {
            return $this->isTypeAllowed($mail->type);
        }

        if ($mail->creator_id == $userId) {
            return true;
        }

        return !$write && $mail->type === self::TYPE_TEMPLATE && $this->isAccessAllowedForUser($mail->access, $userId);
    }

    private function isAccessAllowedForUser(?string $access, int $userId): bool
    {
        if (empty($access)) {
            return false;
        }

        foreach (acym_getGroupsByUser($userId) as $userGroup) {
            if (strpos($access, ','.$userGroup.',') !== false) {
                return true;
            }
        }

        return false;
    }

    public function canCurrentUserSaveType(?string $type): bool
    {
        if (acym_isAdmin()) {
            return $this->isTypeAllowed($type);
        }

        return in_array($type, [self::TYPE_STANDARD, self::TYPE_FOLLOWUP, self::TYPE_WELCOME, self::TYPE_UNSUBSCRIBE, self::TYPE_TEMPLATE], true);
    }

    private function isTypeAllowed(?string $type): bool
    {
        $aclByType = [
            self::TYPE_NOTIFICATION => ['configuration'],
            self::TYPE_OVERRIDE => ['override'],
            self::TYPE_MAILBOX_ACTION => ['bounces'],
            self::TYPE_AUTOMATION => ['automation'],
            self::TYPE_SCENARIO => ['scenarios'],
            self::TYPE_STANDARD => ['campaigns'],
            self::TYPE_FOLLOWUP => ['campaigns'],
            self::TYPE_WELCOME => ['lists', 'campaigns'],
            self::TYPE_UNSUBSCRIBE => ['lists', 'campaigns'],
            self::TYPE_TEMPLATE => ['mails', 'campaigns'],
        ];

        // An add-on type is not mapped to a feature, don't lock it
        if (empty($aclByType[$type])) {
            return true;
        }

        foreach ($aclByType[$type] as $oneAcl) {
            if (acym_isAllowed($oneAcl)) {
                return true;
            }
        }

        return false;
    }

    public function getVersionsById(int $mailId, bool $includeParent = false): array
    {
        $where = $includeParent ? ' OR `id` = '.intval($mailId) : '';

        return $this->decode(
            acym_loadObjectList(
                'SELECT * 
                FROM #__acym_mail 
                WHERE `parent_id` = '.intval($mailId).$where.' ORDER BY id ASC',
                'id'
            )
        );
    }

    /**
     * Get all abtest mails linked to a parent mail, also get the parent mail
     */
    public function getParentAndChildMails(int $parentId): array
    {
        return $this->decode(
            acym_loadObjectList(
                'SELECT * FROM #__acym_mail WHERE parent_id = '.intval($parentId).' OR id = '.intval($parentId),
                'id'
            )
        );
    }

    public function getAllTemplatesByType(array $options): array
    {
        $limit = $options['limit'] ?? 10;
        $offset = $options['offset'] ?? 0;
        $filters = $options['filters'] ?? [];
        $search = $filters['search'] ?? '';
        $templateType = $filters['templateType'] ?? '';

        $conditions = ['`type` = '.acym_escapeDB(self::TYPE_TEMPLATE)];

        if (!empty($search)) {
            $conditions[] = '(name LIKE '.acym_escapeDB('%'.$search.'%').' OR subject LIKE '.acym_escapeDB('%'.$search.'%').')';
        }

        if (!empty($templateType)) {
            if ($templateType === 'drag') {
                $conditions[] = 'drag_editor = 1';
            } else {
                $conditions[] = 'drag_editor = 0';
            }
        }

        $query = 'SELECT * FROM #__acym_mail WHERE '.implode(' AND ', $conditions);

        return $this->decode(acym_loadObjectList($query, '', $offset, $limit));
    }

    public function updateFollowupPriority(bool $previouslyActive, bool $active): void
    {
        if (!$previouslyActive && $active) {
            acym_query(
                'UPDATE `#__acym_queue` AS `queue`
                INNER JOIN `#__acym_mail` AS `mail` ON `queue`.`mail_id` = `mail`.`id`
                SET `queue`.`priority` = 1
                WHERE `mail`.`type` = '.acym_escapeDB(self::TYPE_FOLLOWUP)
            );
        }
    }

    public function getCampaignIdByMailId(int $mailId): int
    {
        $mainMailId = $this->getMainMailId($mailId);

        return intval(acym_loadResult('SELECT id FROM #__acym_campaign WHERE mail_id = '.intval($mainMailId)));
    }

    public function getMainMailId(int $mailId): int
    {
        $parentId = acym_loadResult('SELECT parent_id FROM #__acym_mail WHERE id = '.intval($mailId));

        return empty($parentId) ? $mailId : intval($parentId);
    }

    public function getMailType(int $mailId): string
    {
        return (string)acym_loadResult('SELECT type FROM #__acym_mail WHERE id = '.intval($mailId));
    }
}
