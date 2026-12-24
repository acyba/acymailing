<?php
// context verification

use AcyMailing\Helpers\UpdatemeHelper;

/**
 * To secure text echoed in HTML attributes
 */
function acym_escape(string $text): string
{
    if (empty($text) && !is_numeric($text)) {
        return '';
    }

    if (!preg_match('#[&<>"\']#', $text)) {
        return $text;
    }

    // Existing entities are kept (translations contain &quot; and &nbsp;), except the ones that would turn into
    // a tag once the attribute is read by JavaScript and injected as HTML
    $text = preg_replace('/&(lt|gt|#0*6[02]|#x0*3[ce]);/i', '&amp;$1;', $text);

    return htmlspecialchars($text, ENT_QUOTES, 'UTF-8', false);
}

/**
 * To secure text echoed in HTML content
 */
function acym_escapeHtml(string $text): string
{
    return acym_escape($text);
}

function acym_escapeShortcodes(string $text): string
{
    return str_replace(['[', ']'], ['&#91;', '&#93;'], $text);
}

/**
 * To secure text echoed in HTML content, and whitelisting some HTML tags
 * $allowedHtmlTags:
 *  [
 *      'a' => [
 *          'href' => true
 *      ],
 *      'br' => []
 *  ]
 */
function acym_escapeHtmlWithAllowedTags(string $text, array $allowedHtmlTags = []): string
{
    // Attributes whose value is an URL and must therefore not carry a dangerous scheme.
    $urlAttributes = ['href', 'src', 'xlink:href', 'action', 'formaction'];

    $tagRegex = '#<\s*(/?)\s*([a-z][a-z0-9]*)\b((?:[^>"\']|"[^"]*"|\'[^\']*\')*?)(/?)\s*>#i';
    $parts = preg_split($tagRegex, $text, -1, PREG_SPLIT_DELIM_CAPTURE);
    if ($parts === false) {
        return acym_escape($text);
    }

    $result = '';
    $nbParts = count($parts);
    for ($i = 0; $i < $nbParts; $i += 5) {
        $result .= str_replace(['<', '>', '"'], ['&lt;', '&gt;', '&quot;'], $parts[$i]);
        if ($i + 4 < $nbParts) {
            $result .= acym_rebuildAllowedTag($parts[$i + 1], $parts[$i + 2], $parts[$i + 3], $parts[$i + 4], $allowedHtmlTags, $urlAttributes);
        }
    }

    return $result;
}

function acym_rebuildAllowedTag(string $closing, string $tag, string $attrString, string $selfClosing, array $allowedHtmlTags, array $urlAttributes): string
{
    $tag = strtolower($tag);

    if (!array_key_exists($tag, $allowedHtmlTags)) {
        return '';
    }

    if ($closing === '/') {
        return '</'.$tag.'>';
    }

    $keptAttrs = '';
    if (
        !empty($allowedHtmlTags[$tag])
        && preg_match_all(
            '#([a-z][a-z0-9:_-]*)\s*(?:=\s*("[^"]*"|\'[^\']*\'|[^\s>"\']+))?#i',
            $attrString,
            $attrMatches,
            PREG_SET_ORDER
        )
    ) {
        foreach ($attrMatches as $attr) {
            $name = strtolower($attr[1]);
            if (empty($allowedHtmlTags[$tag][$name])) {
                continue;
            }

            if (!isset($attr[2])) {
                $keptAttrs .= ' '.$name;
                continue;
            }

            $value = $attr[2];
            if ($value[0] === '"' || $value[0] === '\'') {
                $value = substr($value, 1, -1);
            }

            // Drop URL attributes whose value uses a dangerous scheme.
            if (in_array($name, $urlAttributes, true) && acym_hasDangerousUrlScheme($value)) {
                continue;
            }

            $keptAttrs .= ' '.$name.'="'.acym_escape($value).'"';
        }
    }

    $selfClose = $selfClosing === '/' ? ' /' : '';

    return '<'.$tag.$keptAttrs.$selfClose.'>';
}

/**
 * Removes active content (scripts, event handlers, dangerous URLs, embedded frames) from an email HTML written by a non admin user
 */
function acym_filterEmailHtml(string $html): string
{
    if ($html === '' || acym_hasAdminPermissions()) {
        return $html;
    }

    $forbiddenTags = 'script|iframe|object|embed|applet|frameset|frame|base|animate|set';
    $filtered = preg_replace('#<(script|iframe|object|applet|frameset)\b[^>]*>.*?</\1\s*>#is', '', $html);
    if ($filtered !== null) {
        $filtered = preg_replace('#</?('.$forbiddenTags.')\b[^>]*>#i', '', $filtered);
    }

    if ($filtered !== null) {
        $filtered = preg_replace_callback('#<[a-z][a-z0-9:-]*(?:[^>"\']|"[^"]*"|\'[^\']*\')*+>#i', 'acym_filterEmailHtmlTag', $filtered);
    }

    // A regex failure (backtrack limit on a huge body) must not keep the unfiltered HTML
    return $filtered ?? acym_stripTags($html);
}

function acym_filterEmailVersions(array $versions): array
{
    foreach ($versions as $code => $version) {
        if (is_array($version) && isset($version['content'])) {
            $versions[$code]['content'] = acym_filterEmailHtml((string)$version['content']);
        }
        if (is_array($version) && isset($version['content_json'])) {
            $versions[$code]['content_json'] = acym_filterBlocksJson((string)$version['content_json']);
        }
    }

    return $versions;
}

/**
 * The Block Editor document holds the same HTML as the body (texts, Html blocks, links) and the editor renders it
 * as is, so it gets the body's filter: without it the filtered body would sit next to an unfiltered document.
 */
function acym_filterBlocksJson(string $json): string
{
    if ($json === '' || acym_hasAdminPermissions()) {
        return $json;
    }

    // Objects, not arrays: an empty `{}` decoded as an array would come back as `[]` and fail the editor's schema
    $document = json_decode($json);
    if ($document === null) {
        return '';
    }

    return (string)json_encode(acym_filterBlocksValue($document), JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_PRESERVE_ZERO_FRACTION);
}

/**
 * @param mixed $value
 *
 * @return mixed
 */
function acym_filterBlocksValue($value, string $key = '')
{
    if (is_string($value)) {
        if (strpos($value, '<') !== false) {
            $value = acym_filterEmailHtml($value);
        }

        // Plain URL fields (url, linkHref, videoUrl…) become an href or src without going through a tag
        if (preg_match('/(url|href|link)$/i', $key) === 1 && acym_hasDangerousUrlScheme($value)) {
            return '#';
        }

        return $value;
    }

    if (is_array($value)) {
        foreach ($value as $childKey => $child) {
            $value[$childKey] = acym_filterBlocksValue($child, (string)$childKey);
        }
    } elseif (is_object($value)) {
        foreach (get_object_vars($value) as $childKey => $child) {
            $value->$childKey = acym_filterBlocksValue($child, (string)$childKey);
        }
    }

    return $value;
}

function acym_filterEmailHtmlTag(array $tag): string
{
    $tag = (string)preg_replace('#([\s/"\'])on[a-z0-9_-]*\s*=\s*(?:"[^"]*"|\'[^\']*\'|[^\s>]*)#i', '$1', $tag[0]);

    return (string)preg_replace_callback(
        '#([\s/"\'])(href|src|action|formaction|xlink:href|background|poster)\s*=\s*("[^"]*"|\'[^\']*\'|[^\s>]*)#i',
        static function (array $attr): string {
            $value = trim($attr[3], '"\'');
            $isInlineImage = strtolower($attr[2]) === 'src' && preg_match('#^\s*data:image/#i', $value) === 1;
            if ($isInlineImage || !acym_hasDangerousUrlScheme($value)) {
                return $attr[0];
            }

            return $attr[1].$attr[2].'="#"';
        },
        $tag
    );
}

function acym_isValidCssColor(string $color): bool
{
    return preg_match('/^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\)|transparent)$/i', $color) === 1;
}

function acym_hasDangerousUrlScheme(string $url): bool
{
    // Decode entities and remove whitespace/control chars that could hide the scheme.
    $decoded = preg_replace_callback(
        '/&#(x[0-9a-f]+|[0-9]+);?/i',
        static function (array $m): string {
            $code = strtolower($m[1][0]) === 'x' ? (int)hexdec(substr($m[1], 1)) : (int)$m[1];

            return $code < 128 ? chr($code) : '';
        },
        $url
    );
    $normalized = strtolower(preg_replace('/[\s\x00-\x20]+/', '', html_entity_decode($decoded, ENT_QUOTES | ENT_HTML5)));

    return preg_match('#^(?:javascript|data|vbscript):#', $normalized) === 1;
}

/**
 * To secure URLs echoed in HTML attributes
 */
function acym_escapeUrl(?string $url): string
{
    if (empty($url)) {
        return '';
    }

    $url = str_replace(' ', '%20', ltrim($url));
    $url = preg_replace('|[^a-z0-9-~+_.?#=!&;,/:%@$\|*\'()\[\]\\x80-\\xff]|i', '', $url);

    if (empty($url)) {
        return '';
    }

    if (acym_hasDangerousUrlScheme($url)) {
        return '#';
    }

    if (0 !== stripos($url, 'mailto:')) {
        $strip = ['%0d', '%0a', '%0D', '%0A'];
        $count = 1;
        while ($count) {
            $url = str_replace($strip, '', $url, $count);
        }
    }

    $url = str_replace(';//', '://', $url);
    if (strpos($url, ':') === false && !in_array($url[0], ['/', '#', '?'], true) && !preg_match('/^[a-z0-9-]+?\.php/i', $url)) {
        $url = 'https://'.$url;
    }

    $url = str_replace('&amp;', '&#038;', $url);
    $url = str_replace("'", '&#039;', $url);

    if (strpos($url, '[') !== false || strpos($url, ']') !== false) {
        $to_unset = [];
        $urlToParse = $url;

        if (strpos($url, '//') === 0) {
            $to_unset[] = 'scheme';
            $urlToParse = 'placeholder:'.$url;
        } elseif (strpos($url, '/') === 0) {
            $to_unset[] = 'scheme';
            $to_unset[] = 'host';
            $urlToParse = 'placeholder://placeholder'.$url;
        }

        $parsed = acym_parseUrl($urlToParse);

        if (!empty($parsed)) {
            foreach ($to_unset as $key) {
                unset($parsed[$key]);
            }
        }

        $front = '';

        if (isset($parsed['scheme'])) {
            $front .= $parsed['scheme'].'://';
        } elseif ('/' === $url[0]) {
            $front .= '//';
        }

        if (isset($parsed['user'])) {
            $front .= $parsed['user'];
        }

        if (isset($parsed['pass'])) {
            $front .= ':'.$parsed['pass'];
        }

        if (isset($parsed['user']) || isset($parsed['pass'])) {
            $front .= '@';
        }

        if (isset($parsed['host'])) {
            $front .= $parsed['host'];
        }

        if (isset($parsed['port'])) {
            $front .= ':'.$parsed['port'];
        }

        $end_dirty = str_replace($front, '', $url);
        $end_clean = str_replace(['[', ']'], ['%5B', '%5D'], $end_dirty);
        $url = str_replace($end_dirty, $end_clean, $url);
    }

    return acym_escapeShortcodes($url);
}

function acym_arrayToInteger(array &$array): void
{
    $array = @array_map('intval', $array);
}

function acym_getIP(bool $full = false): string
{
    $config = acym_config();
    $ipCollection = $config->get('ip_collection', 'yes');

    if (!$full && $ipCollection === 'no') {
        return '';
    }

    $map = [
        'HTTP_X_FORWARDED_IP',
        'X_FORWARDED_FOR',
        'HTTP_X_FORWARDED_FOR',
        'HTTP_CLIENT_IP',
        'HTTP_X_FORWARDED',
        'HTTP_FORWARDED_FOR',
        'HTTP_FORWARDED',
        'REMOTE_ADDR',
    ];

    $ipAddress = '';
    foreach ($map as $oneAttribute) {
        $serverValue = acym_getVar('string', $oneAttribute, '', 'SERVER');
        if (empty($serverValue) || strlen($serverValue) < 7) {
            continue;
        }

        $ipAddress = $serverValue;
        break;
    }

    // Load balancers and CDNs may put multiple IPs comma separated
    if (strstr($ipAddress, ',') !== false) {
        $addresses = explode(',', $ipAddress);
        $ipAddress = trim(end($addresses));
    }

    // We strip tags here as the ip could be modified by something
    $ipAddress = acym_stripTags($ipAddress);

    if ($full || $ipCollection === 'yes') {
        return $ipAddress;
    }

    return acym_anonymizeIP($ipAddress);
}

function acym_anonymizeIP(string $ipAddress): string
{
    if (empty($ipAddress)) {
        return '';
    }

    // IPv6
    if (strpos($ipAddress, ':') !== false) {
        $packed = inet_pton($ipAddress);
        if ($packed === false) {
            return '';
        }

        $anonymized = substr($packed, 0, 8).str_repeat("\x00", 8);

        return inet_ntop($anonymized);
    }

    // IPv4
    $parts = explode('.', $ipAddress);
    if (count($parts) !== 4) {
        return '';
    }

    $parts[3] = '0';

    return implode('.', $parts);
}

function acym_generateKey(int $length): string
{
    $charactersPool = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
    $randomString = '';
    $max = strlen($charactersPool) - 1;
    for ($i = 0; $i < $length; $i++) {
        $randomString .= $charactersPool[acym_rand(0, $max)];
    }

    return $randomString;
}

function acym_isRobot(): bool
{
    if (empty($_SERVER)) {
        return false;
    }

    // Real calls are made using GET
    $requestMethod = acym_getVar('string', 'REQUEST_METHOD', '', 'SERVER');
    if (!empty($requestMethod) && $requestMethod === 'HEAD') {
        return true;
    }

    // SpamBayes checks the images in the sent emails, so the stats image too... Don't count it as opened!
    $userAgent = acym_getVar('string', 'HTTP_USER_AGENT', '', 'SERVER');
    if (!empty($userAgent) && strpos(strtolower($userAgent), 'spambayes') !== false) {
        return true;
    }

    // Avoid auto-confirming by the Barracuda firewall installed on some mail clients
    $remoteIp = acym_getVar('string', 'REMOTE_ADDR', '', 'SERVER');
    if (!empty($remoteIp) && version_compare($remoteIp, '64.235.144.0', '>=') && version_compare($remoteIp, '64.235.159.255', '<=')) {
        return true;
    }

    return false;
}

function acym_displayErrors(): void
{
    // phpcs:ignore WordPress.PHP.DevelopmentFunctions.prevent_path_disclosure_error_reporting,PluginCheck.CodeAnalysis.PHPErrorReporting.DirectErrorReportingCall -- intended error printing on export and debug mode.
    error_reporting(E_ALL);
    // phpcs:ignore Squiz.PHP.DiscouragedFunctions.Discouraged,PluginCheck.CodeAnalysis.PHPErrorReporting.IniDirectiveDisplay_errors -- Error display is toggled intentionally for debugging purposes.
    @ini_set('display_errors', 1);
}

function acym_checkRobots(): void
{
    $userAgent = acym_getVar('string', 'HTTP_USER_AGENT', null, 'SERVER');
    if (!empty($userAgent) && preg_match('#(libwww-perl|python|googlebot)#i', $userAgent)) {
        die('Not allowed for robots. Please contact us if you are not a robot');
    }
}

function acym_noCache(): void
{
    acym_header('Cache-Control: no-store, no-cache, must-revalidate');
    acym_header('Cache-Control: post-check=0, pre-check=0', false);
    acym_header('Pragma: no-cache');
    acym_header('Expires: Wed, 17 Sep 1975 21:32:10 GMT');
}

function acym_connectionSettingsChanged(array $submitted, array $stored): bool
{
    foreach ($stored as $key => $value) {
        if (!isset($submitted[$key]) || (empty($submitted[$key]) && empty($value))) {
            continue;
        }

        if (strcasecmp(trim((string)$submitted[$key]), trim((string)$value)) !== 0) {
            return true;
        }
    }

    return false;
}

function acym_conditionsContainRestrictedFilter($data): bool
{
    if (!is_array($data)) {
        return false;
    }

    foreach ($data as $key => $value) {
        $filterName = strtolower((string)$key);
        if ($filterName === 'sqladvanced' && is_array($value) && (!empty($value['query']) || !empty($value['conn_host']))) {
            return true;
        }
        if (in_array($filterName, ['import', 'universalfilter'], true) && is_array($value) && !empty($value['conn_table'])) {
            return true;
        }
        if (is_array($value) && acym_conditionsContainRestrictedFilter($value)) {
            return true;
        }
    }

    return false;
}

function acym_blockRestrictedFilterAjax($conditions): void
{
    if (acym_conditionsContainRestrictedFilter($conditions) && !acym_hasAdminPermissions()) {
        acym_sendAjaxResponse(acym_translation('ACYM_ACCESS_DENIED'), [], false);
    }
}

function acym_isAllowed(string $controller, string $task = ''): bool
{
    if ($controller === 'dashboard') {
        // Promotional pages and the home page hold no sensitive data, but they stay reserved to the back-end users
        if (in_array($task, ['acychecker', 'features', 'listing', 'upgrade'])) {
            return acym_hasBackofficeAccess();
        }

        return acym_isAllowed('configuration');
    }

    $controller = str_replace('front', '', $controller);

    $config = acym_config();
    $globalAccess = $config->get('acl_'.$controller, ACYM_ADMIN_GROUP);
    if ($globalAccess === 'all') {
        return true;
    }

    $globalAccess = explode(',', $globalAccess);
    $globalAccess[] = ACYM_ADMIN_GROUP;

    $userId = acym_currentUserId();
    if (empty($userId)) {
        return false;
    }

    $userGroups = acym_getGroupsByUser($userId);
    if (empty($userGroups)) {
        return false;
    }

    foreach ($userGroups as $oneGroup) {
        if (in_array($oneGroup, $globalAccess)) {
            return true;
        }
    }

    // Having access to campaigns gives access to some email actions
    if ($controller === 'mails' && $task === 'getTemplateAjax' && acym_isAllowed('campaigns')) {
        return true;
    }

    // The language management is made in the configuration
    if ($controller === 'language' && acym_isAllowed('configuration')) {
        return true;
    }

    // When editing a campaign or a template, the user might need attachments
    if ($controller === 'file' && (acym_isAllowed('campaigns') || acym_isAllowed('mails'))) {
        return true;
    }

    // When editing a campaign, one can need to get a segment's number of affected users from the segment step
    if (in_array($task, ['countResultsTotal', 'countGlobalBySegmentId', 'countResults']) && acym_isAllowed('campaigns')) {
        return true;
    }

    // When editing an email, lists might be loaded with ajax
    if ($controller === 'lists' && $task === 'setAjaxListing' && (acym_isAllowed('campaigns') || acym_isAllowed('mails'))) {
        return true;
    }

    // The zones and the editor's interface texts are used in the editor
    if (
        in_array($controller, ['zones', 'editor'], true)
        && (
            acym_isAllowed('campaigns')
            || acym_isAllowed('mails')
        )
    ) {
        return true;
    }

    // Togglable icons are located in most features
    if (
        $controller === 'toggle'
        && (
            acym_isAllowed('campaigns')
            || acym_isAllowed('mails')
            || acym_isAllowed('automation')
            || acym_isAllowed('segments')
            || acym_isAllowed('scenarios')
            || acym_isAllowed('forms')
            || acym_isAllowed('users')
            || acym_isAllowed('lists')
            || acym_isAllowed('fields')
            || acym_isAllowed('bounces')
        )
    ) {
        return true;
    }

    // The add-ons are used in the editor and the filters
    if (
        $controller === 'dynamics'
        && (
            acym_isAllowed('campaigns')
            || acym_isAllowed('mails')
            || acym_isAllowed('automation')
            || acym_isAllowed('segments')
            || acym_isAllowed('scenarios')
        )
    ) {
        return true;
    }

    // The entity select is used in multiple features
    if (
        $task === 'loadEntityFront'
        && (
            acym_isAllowed('campaigns')
            || acym_isAllowed('mails')
            || acym_isAllowed('users')
            || acym_isAllowed('lists')
        )
    ) {
        return true;
    }

    return false;
}

function acym_raiseError(int $code, string $message): void
{
    // phpcs:ignore WordPress.WP.EnqueuedResources.NonEnqueuedStylesheet -- Ending script here, no hook available.
    echo '<link type="text/css" rel="stylesheet" href="'.acym_escapeUrl(ACYM_CSS.'back_global.min.css?v='.filemtime(ACYM_MEDIA.'css'.DS.'back_global.min.css')).'">';
    echo '<div id="acym_wrapper">';
    acym_display('Error '.$code.': '.$message, 'error', false);
    echo '</div>';
    http_response_code($code);
    exit;
}

/**
 * Check if the license is valid, make this check weekly
 */
function acym_isLicenseValidWeekly(): bool
{
    $config = acym_config();
    $expirationDate = $config->get('expirationdate', 0);
    // $expirationDate is empty when no call has been made yet on our server, or when it is a Starter license. Starter licenses don't have access to the cron
    if (empty($expirationDate) || (time() - 604800) > $config->get('lastlicensecheck', 0)) {
        UpdatemeHelper::getLicenseInfo();
        $config = acym_config(true);
        $expirationDate = $config->get('expirationdate', 0);
    }

    return $expirationDate >= time();
}

function acym_getAutologinAllowedGroups(): array
{
    $defaultGroups = ACYM_CMS === 'joomla' ? '2' : 'subscriber,customer';

    return array_filter(explode(',', (string)acym_config()->get('autologin_groups', $defaultGroups)), 'strlen');
}

function acym_isAutologinAllowedForUser(int $cmsId): bool
{
    $userGroups = acym_getGroupsByUser($cmsId, false);
    if (empty($userGroups)) {
        return false;
    }

    return empty(array_diff(array_map('strval', $userGroups), acym_getAutologinAllowedGroups()));
}

/**
 * The OAuth state carries the form token so the provider gives it back to us, the authorization code can then only be
 * redeemed by the administrator who started the authentication.
 */
function acym_getOauthState(bool $isSmtp): string
{
    return 'acymailing'.($isSmtp ? 'smtp' : 'bounce').'|'.acym_getFormToken();
}

function acym_getOauthRedirectUrl(string $state, string $code): string
{
    $authTypes = [
        'acymailingsmtp' => 'smtp',
        'acymailingbounce' => 'bounce',
    ];

    $stateParts = explode('|', $state, 2);

    if (empty($authTypes[$stateParts[0]]) || empty($stateParts[1])) {
        return '';
    }

    $tokenName = strtok(acym_getFormToken(), '=');
    $tokenParts = explode('=', $stateParts[1], 2);

    if (count($tokenParts) !== 2 || $tokenParts[0] !== $tokenName) {
        return '';
    }

    $token = $tokenName.'='.urlencode($tokenParts[1]);

    return acym_completeLink('configuration&auth_type='.$authTypes[$stateParts[0]].'&code='.urlencode($code).'&'.$token, false, true);
}

/**
 * Generate a time-limited autologin token for a subscriber.
 * Token format: hex(timestamp).hmac_signature
 * The token is bound to the subscriber ID and their secret key, and signed with the site's auth salt.
 */
function acym_generateAutologinToken(int $subId, string $subKey): string
{
    $timestamp = time();
    $payload = $subId.'|'.$timestamp;
    $secret = $subKey.acym_getSiteSalt();
    $signature = hash_hmac('sha256', $payload, $secret);

    return dechex($timestamp).'.'.$signature;
}

/**
 * Verify an autologin token. Returns true if the token is valid and not expired.
 *
 * @param int    $subId     The subscriber ID
 * @param string $token     The token from the URL
 * @param string $storedKey The subscriber's stored secret key
 */
function acym_verifyAutologinToken(int $subId, string $token, string $storedKey): bool
{
    $parts = explode('.', $token, 2);
    if (count($parts) !== 2) {
        return false;
    }

    $timestamp = @hexdec($parts[0]);
    $signature = $parts[1];

    if (empty($timestamp) || $timestamp <= 0) {
        return false;
    }

    $config = acym_config();
    $maxAgeHours = intval($config->get('autologin_token_duration', 48));
    $maxAge = $maxAgeHours * 3600;

    if ((time() - $timestamp) > $maxAge) {
        return false;
    }

    $payload = $subId.'|'.$timestamp;
    $secret = $storedKey.acym_getSiteSalt();
    $expectedSignature = hash_hmac('sha256', $payload, $secret);

    return hash_equals($expectedSignature, $signature);
}
