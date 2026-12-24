import React, { useMemo } from 'react';
import { renderToStaticMarkup } from '../../editor/';
import { TReaderDocument } from '../../editor/Reader/core';
import { useDocument, useGlobalStyles } from '../../documents/editor/EditorContext';
import { usePhpConfig } from '../../PhpConfigContext';
import CodePanel from './CodePanel';

export default function HtmlPanel() {
  const document = useDocument();
  const globalStyles = useGlobalStyles();
  const phpConfig = usePhpConfig();
  const code = useMemo(
    () => renderToStaticMarkup(document as unknown as TReaderDocument, { rootBlockId: 'root', globalStyles, phpConfig }),
    [document, globalStyles, phpConfig],
  );
  return <CodePanel type="html" value={code} />;
}
