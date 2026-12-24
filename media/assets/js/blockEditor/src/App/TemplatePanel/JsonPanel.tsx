import React, {useMemo} from 'react';

import {useDocument} from '../../documents/editor/EditorContext';
import {serializeDocument} from '../../documents/editor/schema';

import CodePanel from './CodePanel';

export default function JsonPanel() {
    const document = useDocument();
    const code = useMemo(() => serializeDocument(document, true), [document]);
    return <CodePanel type="json" value={code} />;
}
