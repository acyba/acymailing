import React from 'react';
import { useGlobalStyles } from '../documents/editor/EditorContext';
import { buildElementCssRule, generateStylesheet } from '../documents/editor/globalStylesTypes';

// .acym-text-block mirrors 'p' rules because Text blocks render <div>, not <p>.
const DTEXT_CSS = `
.acym_dynamic_text {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  background: #e3f2fd;
  border: 1px solid #90caf9;
  border-radius: 3px;
  padding: 1px 4px;
  font-size: inherit;
  line-height: inherit;
  color: #1565c0;
  cursor: default;
  user-select: all;
  white-space: nowrap;
  vertical-align: baseline;
}
.acym_dynamic_remove {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 14px;
  height: 14px;
  font-size: 12px;
  line-height: 1;
  font-style: normal;
  color: #1565c0;
  cursor: pointer;
  border-radius: 50%;
  opacity: 0.6;
  flex-shrink: 0;
}
.acym_dynamic_remove:hover {
  opacity: 1;
  background: rgba(21, 101, 192, 0.15);
}
`;

export default function GlobalStylesInjector() {
  const globalStyles = useGlobalStyles();
  const css =
    generateStylesheet(globalStyles, false) +
    buildElementCssRule('.acym-text-block', globalStyles.elements.p) +
    DTEXT_CSS;

  return <style dangerouslySetInnerHTML={{ __html: css }} />;
}
