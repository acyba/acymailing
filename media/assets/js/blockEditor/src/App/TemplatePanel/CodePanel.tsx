import React, { useMemo } from 'react';

// js-beautify, already shipped as media/js/libraries/beautify-html.min.js and already used by the WYSID
// code editor (vue/applications/code_editor.js) with these same options. AcymController loads it beside
// the editor bundle.
declare const html_beautify: ((source: string, options?: Record<string, unknown>) => string) | undefined;

const INDENT = { indent_size: 2, wrap_line_length: '120' };

function formatHtml(value: string): string {
  // Malformed markup (a stray closing tag in an Html block, or a converted WYSID mail) stays unformatted
  try {
    return typeof html_beautify === 'function' ? html_beautify(value, INDENT) : value;
  } catch {
    return value;
  }
}

function formatJson(value: string): string {
  // Unparseable JSON is shown as is instead of leaving the panel blank
  try {
    return JSON.stringify(JSON.parse(value), null, 2);
  } catch {
    return value;
  }
}

type CodePanelProps = {
  type: 'json' | 'html';
  value: string;
};

export default function CodePanel({ type, value }: CodePanelProps) {
  const code = useMemo(() => (type === 'html' ? formatHtml(value) : formatJson(value)), [type, value]);

  return (
    <pre
      style={{ margin: 0, padding: 16 }}
      onClick={(ev) => {
        window.getSelection()?.selectAllChildren(ev.currentTarget);
      }}
    >
      {code}
    </pre>
  );
}
