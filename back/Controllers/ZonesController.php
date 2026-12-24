<?php

namespace AcyMailing\Controllers;

use AcyMailing\Core\AcymController;
use AcyMailing\Classes\ZoneClass;

class ZonesController extends AcymController
{
    private const ZONE_IMAGE_FOLDER = ACYM_UPLOAD_FOLDER.'zones'.DS;

    public function save(): void
    {
        acym_checkToken();

        $zone = new \stdClass();
        $zone->name = acym_getVar('string', 'name');
        $zone->content = acym_filterEmailHtml(acym_getVar('string', 'content', '', 'default', ACYM_ALLOWRAW));

        if (empty($zone->name) || empty($zone->content)) {
            acym_sendAjaxResponse(acym_translation('ACYM_FAILED_CUSTOM_ZONE_SAVE'), [], false);
        }

        $zoneClass = new ZoneClass();
        $existingZone = $zoneClass->getOneByName($zone->name);

        if (!empty($existingZone)) {
            acym_sendAjaxResponse(acym_translation('ACYM_FAILED_CUSTOM_ZONE_SAVE_EXISTING'), [], false);
        }

        $zone->id = $zoneClass->save($zone);

        $dataResponse = ['id' => $zone->id];

        $image = acym_getVar('array', 'image', [], 'FILES');
        if (!empty($image['name'])) {
            $extension = pathinfo($image['name']);
            $newPath = self::ZONE_IMAGE_FOLDER.$zone->id.'.'.$extension['extension'];

            if (strtolower($extension['extension']) === 'svg' && !acym_isSvgFileSafe($image['tmp_name'])) {
                acym_sendAjaxResponse(acym_translation('ACYM_FAILED_CUSTOM_ZONE_SAVE'), [], false);
            }

            if (in_array($extension['extension'], acym_getImageFileExtensions(true)) && acym_uploadFile($image['tmp_name'], ACYM_ROOT.$newPath)) {
                $zone->image = $newPath;
                $savedZoneId = $zoneClass->save($zone);
                if (!empty($savedZoneId)) {
                    $dataResponse['image'] = acym_rootURI().str_replace(DS, '/', $newPath);
                }
            }
        }

        acym_sendAjaxResponse('', $dataResponse);
    }

    private function getZoneData(): array
    {
        acym_checkToken();
        $zoneId = acym_getVar('int', 'zoneId', 0);
        if (empty($zoneId)) {
            acym_sendAjaxResponse(acym_translation('ACYM_FAILED_CUSTOM_ZONE_FIND'), [], false);
        }

        $zoneClass = new ZoneClass();
        $zone = $zoneClass->getOneById($zoneId);
        if (empty($zone)) {
            acym_sendAjaxResponse(acym_translation('ACYM_FAILED_CUSTOM_ZONE_FIND'), [], false);
        }

        return [
            'zoneClass' => $zoneClass,
            'zoneId' => $zoneId,
            'zone' => $zone,
        ];
    }

    public function getForInsertion(): void
    {
        $zoneData = $this->getZoneData();

        acym_sendAjaxResponse('', ['content' => $zoneData['zone']->content]);
    }

    public function getAll(): void
    {
        acym_checkToken();

        $zoneClass = new ZoneClass();
        $zones = $zoneClass->getAll();

        $list = [];
        foreach ($zones as $zone) {
            $content = $zone->content ?? '';
            // Only expose block-editor zones (JSON envelope starting with '{').
            // Legacy WYSID zones are HTML and stay invisible to the React editor.
            if (empty($content) || substr(ltrim($content), 0, 1) !== '{') {
                continue;
            }
            $list[] = [
                'id' => (int)$zone->id,
                'name' => $zone->name,
                'image' => !empty($zone->image) ? acym_rootURI().$zone->image : null,
            ];
        }

        acym_sendAjaxResponse('', ['zones' => $list]);
    }

    public function delete(): void
    {
        $zoneData = $this->getZoneData();
        $zoneData['zoneClass']->delete([$zoneData['zoneId']]);

        acym_sendAjaxResponse();
    }
}
