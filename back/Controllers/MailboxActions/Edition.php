<?php

namespace AcyMailing\Controllers\MailboxActions;

use AcyMailing\Classes\ListClass;
use AcyMailing\Classes\MailboxClass;
use AcyMailing\Helpers\MailboxHelper;
use AcyMailing\Types\DelayType;

trait Edition
{
    public function mailboxAction(): void
    {
        $mailboxClass = new MailboxClass();
        acym_setVar('layout', 'mailbox_action');
        $mailboxId = acym_getVar('int', 'mailboxId', 0);
        $listsClass = new ListClass();

        if (!empty($mailboxId)) {
            $mailboxAction = $mailboxClass->getOneById($mailboxId);
            $this->breadcrumb[acym_translation($mailboxAction->name)] = acym_completeLink('bounces&task=mailboxAction&mailboxId='.$mailboxId);
        } else {
            $this->breadcrumb[acym_translation('ACYM_NEW')] = acym_completeLink('bounces&task=mailboxAction');
            $mailboxAction = new \stdClass();
            $mailboxAction->name = '';
            $mailboxAction->active = 0;
            $mailboxAction->frequency = 900;
            $mailboxAction->description = '';

            $mailboxAction->server = '';
            $mailboxAction->username = '';
            $mailboxAction->password = '';
            $mailboxAction->connection_method = 'imap';
            $mailboxAction->secure_method = 'ssl';
            $mailboxAction->port = '';
            $mailboxAction->self_signed = 1;

            $mailboxAction->delete_wrong_emails = 0;
            $mailboxAction->conditions = [
                'sender' => '',
                'specific' => '',
                'groups' => '',
                'lists' => '',
                'subject' => '',
                'subject_text' => '',
                'subject_regex' => '',
                'subject_remove' => 1,
            ];

            $mailboxAction->actions = [];
            $mailboxAction->senderfrom = 0;
            $mailboxAction->senderto = 0;
        }

        if (empty($mailboxAction->conditions['groups'])) {
            $mailboxAction->conditions['groups'] = [];
        }

        if (empty($mailboxAction->conditions['lists'])) {
            $mailboxAction->conditions['lists'] = [];
        }

        acym_trigger('onAcymMailboxActionDefine', [&$actions]);

        $actionOptions = ['' => acym_translation('ACYM_CHOOSE_ACTION')];
        foreach ($actions as $key => $oneAction) {
            $actionOptions[$key] = $oneAction->name;
        }

        $data = [
            'mailboxId' => $mailboxId,
            'mailboxActions' => $mailboxAction,
            'delayType' => new DelayType(),
            'groups' => acym_getGroups(),
            'lists' => $listsClass->getAllWithIdName(),
            'actionDeclarations' => $actions,
            'actionOptions' => $actionOptions,
        ];

        parent::display($data);
    }

    public function applyMailboxAction(): void
    {
        $this->storeMailboxAction();
        $this->mailboxAction();
    }

    public function saveMailboxAction(): void
    {
        $this->storeMailboxAction();
        $this->listing();
    }

    public function storeMailboxAction(): void
    {
        acym_checkToken();

        $mailbox = acym_getVar('array', 'mailbox', []);
        $mailboxClass = new MailboxClass();
        $mailboxObject = new \stdClass();

        foreach ($mailbox as $column => $value) {
            acym_secureDBColumn($column);
            if (is_array($value) || is_object($value)) {
                $mailboxObject->$column = json_encode($value);
            } else {
                $mailboxObject->$column = $value;
            }
        }

        $actions = acym_getVar('array', 'acym_action', []);
        $mailboxObject->actions = [];
        foreach ($actions as $oneAction) {
            if (empty($oneAction['action'])) {
                continue;
            }

            $mailboxObject->actions[] = [$oneAction['action'] => $oneAction[$oneAction['action']]];
        }
        $mailboxObject->actions = json_encode($mailboxObject->actions);

        $storedMailbox = empty($mailboxObject->id) ? null : $mailboxClass->getOneById((int)$mailboxObject->id);
        if (isset($mailboxObject->server) && !$this->isMailboxServerAllowed((string)$mailboxObject->server, (string)($storedMailbox->server ?? ''))) {
            acym_enqueueMessage(acym_translation('ACYM_MAILBOX_SERVER_INTERNAL'), 'error');

            return;
        }

        if (!empty($mailboxObject->password) && trim($mailboxObject->password, '*') === '') {
            unset($mailboxObject->password);
        }

        if (!isset($mailboxObject->password) && !empty($mailboxObject->id)) {
            $storedSettings = [
                'server' => $storedMailbox->server ?? '',
                'port' => $storedMailbox->port ?? '',
                'connection_method' => $storedMailbox->connection_method ?? '',
                'secure_method' => $storedMailbox->secure_method ?? '',
                'self_signed' => $storedMailbox->self_signed ?? '',
            ];
            if (!empty($storedMailbox->password) && acym_connectionSettingsChanged((array)$mailboxObject, $storedSettings)) {
                $mailboxObject->password = '';
                acym_enqueueMessage(acym_translation('ACYM_PASSWORD_CLEARED_CONNECTION_CHANGED'), 'warning');
            }
        }

        $mailboxId = $mailboxClass->save($mailboxObject);

        if (empty($mailboxId)) {
            acym_enqueueMessage(acym_translation('ACYM_ERROR_SAVING'), 'error');
        } else {
            acym_enqueueMessage(acym_translation('ACYM_SUCCESSFULLY_SAVED'));
            acym_setVar('mailboxId', $mailboxId);
        }
    }

    public function testMailboxAction(): void
    {
        acym_checkToken();

        $mailbox = acym_getVar('array', 'mailbox', []);

        if (empty($mailbox)) {
            acym_sendAjaxResponse(acym_translation('ACYM_NO_CONFIGURATION'), [], false);
        }

        $mailbox = (object)$mailbox;

        $storedServer = '';
        if (($mailbox->id ?? '') === 'configuration') {
            $storedServer = (string)$this->config->get('bounce_server');
        } elseif (!empty($mailbox->id)) {
            $mailboxClass = new MailboxClass();
            $storedServer = (string)($mailboxClass->getOneById((int)$mailbox->id)->server ?? '');
        }

        if (!$this->isMailboxServerAllowed((string)($mailbox->server ?? ''), $storedServer)) {
            acym_sendAjaxResponse(acym_translation('ACYM_MAILBOX_SERVER_INTERNAL'), [], false);
        }

        // If this is not a new mailbox or if it is not from the configuration menu, we need to get the password from the database
        if (!empty($mailbox->id)) {
            if ($mailbox->id !== 'configuration') {
                // We check if the password has not changed
                if (empty(trim($mailbox->password, '*'))) {
                    $mailboxClass = new MailboxClass();
                    $mailboxFromDatabase = $mailboxClass->getOneById($mailbox->id);
                    if (!empty($mailboxFromDatabase) && $this->isSameMailboxHost($mailbox->server ?? '', $mailboxFromDatabase->server)) {
                        $mailbox->password = $mailboxFromDatabase->password;
                    }
                }
            } elseif (empty(trim($mailbox->password, '*'))) {
                // If it comes from the configuration menu, we need to get the password from the config table (not the mailbox_action table)
                if ($this->isSameMailboxHost($mailbox->server ?? '', $this->config->get('bounce_server'))) {
                    $mailbox->password = $this->config->get('bounce_password');
                    $mailbox->bounce_access_token = str_replace('Bearer ', '', $this->config->get('bounce_access_token', ''));
                    if (empty($mailbox->connection_method)) {
                        $mailbox->connection_method = $this->config->get('connection_method', 'imap');
                    }
                }
            }
        }

        $mailboxHelper = new MailboxHelper();
        try {
            $isConnectionValid = $mailboxHelper->isConnectionValid($mailbox);
        } catch (\Exception $e) {
            $this->mailboxReport[] = $e->getMessage();
        }

        if (empty($isConnectionValid)) {
            acym_sendAjaxResponse(acym_translation('ACYM_CONNECTION_FAILED'), ['report' => $this->mailboxReport], false);
        } else {
            acym_sendAjaxResponse(acym_translation('ACYM_CONNECTION_SUCCESSFUL'));
        }
    }

    private function isMailboxServerAllowed(string $server, string $storedServer = ''): bool
    {
        if (acym_hasAdminPermissions() || $this->isSameMailboxHost($server, $storedServer)) {
            return true;
        }

        $host = strtok((string)preg_replace('#^(ssl|tls)://#i', '', trim($server)), '/');

        return $host !== false && acym_isPublicUrl('http://'.$host.'/');
    }

    private function isSameMailboxHost($submittedServer, $storedServer): bool
    {
        $storedServer = trim((string)$storedServer);
        if ($storedServer === '') {
            return false;
        }

        return strcasecmp(trim((string)$submittedServer), $storedServer) === 0;
    }
}
