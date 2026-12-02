<?php
// context verification

function acym_getLogPath(string $filename = '', bool $create = false): string
{
    $reportPath = ACYM_LOGS_FOLDER.$filename;
    $reportPath = acym_cleanPath(ACYM_ROOT.trim(html_entity_decode($reportPath)));

    if ($create) {
        $folder = empty($filename) ? $reportPath : dirname($reportPath);
        if (is_dir($folder)) {
            acym_secureDir($folder);
        } else {
            acym_createDir($folder, true, true);
        }
    }

    return $reportPath;
}

function acym_isValidCronReportPath(string $path): bool
{
    return preg_match('#^[a-z0-9/_\-{}]*\.log$#i', trim(html_entity_decode($path))) === 1;
}

function acym_getCronReportPath(bool $create = false): string
{
    $path = trim(html_entity_decode(acym_config()->get('cron_savepath', '')));
    if (!acym_isValidCronReportPath($path)) {
        return '';
    }

    $reportPath = acym_cleanPath(ACYM_ROOT.str_replace(['{year}', '{month}'], [gmdate('Y'), gmdate('m')], $path));

    if ($create) {
        acym_getLogPath('', true);
        acym_createDir(dirname($reportPath), true, true);
    }

    return $reportPath;
}
