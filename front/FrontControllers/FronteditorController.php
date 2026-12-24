<?php

namespace AcyMailing\FrontControllers;

use AcyMailing\Controllers\EditorController;

// The block editor loads its interface texts from here when it is opened on the front end
class FronteditorController extends EditorController
{
    public function __construct()
    {
        parent::__construct();

        $this->menuAlias = [
            'index.php?option=com_acym&view=frontcampaigns&layout=listing' => 'index.php?option=com_acym&view=frontcampaigns&layout=campaigns',
        ];
        $this->allowedTasks = [
            'index.php?option=com_acym&view=frontlists&layout=listing' => [
                'getEditorTranslations',
            ],
            'index.php?option=com_acym&view=frontcampaigns&layout=campaigns' => [
                'getEditorTranslations',
            ],
        ];
    }
}
