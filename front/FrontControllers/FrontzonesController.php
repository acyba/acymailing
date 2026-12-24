<?php

namespace AcyMailing\FrontControllers;

use AcyMailing\Controllers\ZonesController;

class FrontzonesController extends ZonesController
{
    public function __construct()
    {
        parent::__construct();

        $this->menuAlias = [
            'index.php?option=com_acym&view=frontcampaigns&layout=listing' => 'index.php?option=com_acym&view=frontcampaigns&layout=campaigns',
        ];
        $this->allowedTasks = [
            'index.php?option=com_acym&view=frontlists&layout=listing' => [
                'getForInsertion',
                // The block editor lists the saved zones itself, WYSID gets them in the page
                'getAll',
            ],
            'index.php?option=com_acym&view=frontcampaigns&layout=campaigns' => [
                'getForInsertion',
                'getAll',
            ],
        ];
    }
}
