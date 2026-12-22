<?php

namespace AcyMailing\Helpers;

use AcyMailing\Core\AcymObject;

class UpdatemeHelper extends AcymObject
{
    public static function getDefaultHeaders(): array
    {
        $config = acym_config();
        $apiKey = $config->get('license_key', '');

        return [
            'Content-Type' => 'application/json',
            'API-KEY' => $apiKey,
        ];
    }

    public static function call(string $path, string $method = 'GET', array $data = [], array $headers = [], array $options = []): array
    {
        $url = ACYM_UPDATEME_API_URL.$path;

        // No array merge because we need to keep the keys
        $headers = $headers + self::getDefaultHeaders();

        if (ACYM_CMS === 'joomla' && acym_getCMSConfig('proxy_enable', false)) {
            // https://github.com/WordPress/Requests/blob/stable/docs/proxy.md
            $options['proxy'] = ['host' => acym_getCMSConfig('proxy_host', '').':'.acym_getCMSConfig('proxy_port', '')];
            if (!empty(acym_getCMSConfig('proxy_user', '')) && !empty(acym_getCMSConfig('proxy_pass', ''))) {
                $options['proxy']['auth'] = acym_getCMSConfig('proxy_user', '').':'.acym_getCMSConfig('proxy_pass', '');
            }
        }
        $options['verifySsl'] = false;
        $options['headers'] = $headers;
        $options['method'] = $method;
        $options['data'] = $data;
        $request = acym_makeCurlCall($url, $options);

        if (!empty($request['error'])) {
            acym_logError('Error while calling our API on path '.$path.' with the message: '.$request['error'], 'updateme');

            return [];
        }

        $return = $request;
        $return['success'] = true;

        if ($request['status_code'] < 200 || $request['status_code'] > 299) {
            acym_logError('Error while calling updateme on path '.$path.' with the status code: '.$request['status_code']."\r\n and body".json_encode($request), 'updateme');
            if (!empty($request['message']) && $request['message'] === 'MAX_SITES_ATTACH') {
                acym_enqueueMessage(acym_translation('ACYM_REACHED_MAX_SITES_ATTACHED'), 'error');
            }
            $return['success'] = false;
        }

        return $return;
    }

    /**
     * The domain identifying this website on our server. It must stay the same on every request,
     * so it never goes through the multilingual filters that translate the site URL on the front-end
     */
    public static function getLicenseDomain(): string
    {
        $config = acym_config();

        $customUrl = trim((string)$config->get('different_admin_url_value', ''));
        if (!empty($config->get('different_admin_url_toggle', 0)) && !empty($customUrl)) {
            return $customUrl;
        }

        return rtrim(acym_rootURI(false, null, true), '/').'/';
    }

    public static function getLicenseInfo(bool $ajax = false): void
    {
        // Get any error correctly
        ob_start();
        $config = acym_config(true);
        $url = 'public/getLicenseInfo';
        // Know which version to look at
        $url .= '?level='.urlencode(strtolower($config->get('level', 'starter')));
        if (acym_level(ACYM_ESSENTIAL) || $config->get('isTrial', 0) == 1) {
            // Tell the user if the automatic features are available for the current installation
            $url .= '&domain='.urlencode(rtrim(self::getLicenseDomain(), '/'));
        }
        // Tell the user if a newer version is available
        $url .= '&version=latest';
        $userInformation = self::call($url);
        $warnings = ob_get_clean();
        $result = (!empty($warnings) && acym_isDebug()) ? $warnings : '';

        // A partial or failed answer must never overwrite the stored license information
        if (empty($userInformation['success']) || !isset($userInformation['expiration'])) {
            $config->saveConfig(['lastlicensecheck' => time()]);
            if ($ajax) {
                acym_sendAjaxResponse(
                    '',
                    [
                        'content' => '<br/><span style="color:#C10000;">'.acym_translation('ACYM_ERROR_LOAD_FROM_ACYBA').'</span><br/>'.$result,
                        'lastcheck' => acym_date(time(), 'ACYM_DATE_FORMAT_LC2'),
                    ],
                    false
                );
            }

            return;
        }

        $newConfig = [
            'latestversion' => $userInformation['latestversion'] ?? $config->get('latestversion'),
            'expirationdate' => $userInformation['expiration'],
            'lastlicensecheck' => time(),
        ];

        $licenseKey = $config->get('license_key');
        if (!empty($licenseKey)) {
            $newConfig['isTrial'] = empty($userInformation['isTrial']) ? 0 : 1;
        }

        $config->saveConfig($newConfig);

        // The automated tasks cron is removed while the license is invalid, restore it as soon as the license is valid again
        if ((int)$userInformation['expiration'] >= time()) {
            acym_syncAutomatedTasksCron(true);
        }

        //check for plugins
        acym_checkPluginsVersion();
    }
}
