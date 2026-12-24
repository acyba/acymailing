import React from 'react';

import {FileDownloadOutlined} from '@mui/icons-material';
import {IconButton, Tooltip} from '@mui/material';

import {getDocument} from '../../../documents/editor/EditorContext';
import {serializeDocument} from '../../../documents/editor/schema';
import {NO_STYLE_LINK_CLASS} from '../../../documents/editor/globalStylesTypes';

export default function DownloadJson() {
    // Built on click, before the browser follows the link: serializing on every edit was only for this href
    const setHref = (event: React.MouseEvent<HTMLAnchorElement>) => {
        event.currentTarget.href = `data:text/plain,${encodeURIComponent(serializeDocument(getDocument(), true))}`;
    };

    return (
        <Tooltip title={t('ACYM_DOWNLOAD_JSON_FILE')}>
            {/* Rendered as a link: without this class the email's link style, injected in the same shadow root, colours it */}
            <IconButton href="#" onClick={setHref} download="emailTemplate.json" className={NO_STYLE_LINK_CLASS}>
                <FileDownloadOutlined fontSize="small" />
            </IconButton>
        </Tooltip>
    );
}
