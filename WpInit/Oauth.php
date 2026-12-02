<?php

namespace AcyMailing\WpInit;

defined('ABSPATH') || die('Restricted Access');

class Oauth
{
    public function __construct()
    {
        $code = acym_getVar('string', 'code');
        $state = acym_getVar('string', 'state');

        if (empty($code) || empty($state)) {
            return;
        }

        $redirectUrl = acym_getOauthRedirectUrl($state, $code);

        if (!empty($redirectUrl)) {
            acym_redirect($redirectUrl);
        }
    }
}
