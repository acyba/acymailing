import React, { useState } from 'react';

import { ExtensionOutlined } from '@mui/icons-material';

import { PluginIntegration } from '@/services/dynamicService';

function readHostGlyph(html: string): { content: string; fontFamily: string } | null {
  const hostDocument = window.document;
  const probe = hostDocument.createElement('div');
  probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none';
  probe.innerHTML = html;
  hostDocument.body.appendChild(probe);
  const before = probe.firstElementChild ? getComputedStyle(probe.firstElementChild, '::before') : null;
  const content = before && before.content !== 'none' ? before.content.replace(/^["']|["']$/g, '') : '';
  const glyph = before && content ? { content, fontFamily: before.fontFamily } : null;
  probe.remove();
  return glyph;
}

type Props = {
  plugin: PluginIntegration;
  size?: number;
};

export default function PluginIcon({ plugin, size = 20 }: Props) {
  const [glyph] = useState(() => (plugin.icontype === 'raw' ? readHostGlyph(plugin.icon) : null));

  if (plugin.icontype === 'raw') {
    if (!glyph) return <ExtensionOutlined sx={{ fontSize: size }} />;
    return <span style={{ fontFamily: glyph.fontFamily, fontSize: size, lineHeight: 1 }}>{glyph.content}</span>;
  }

  return <img src={plugin.icon} alt="" style={{ width: size, height: size }} />;
}
