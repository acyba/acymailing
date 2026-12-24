import React, { useCallback } from 'react';

import { setSelectedBlockId } from '../../editor/EditorContext';
import EditorChildrenIds from '../helpers/EditorChildrenIds';
import { getFontFamily } from '../helpers/fontFamily';
import { EMAIL_CANVAS_WIDTH, EMAIL_LAYOUT_DEFAULTS } from '../../editor/emailDefaults';
import useChildrenChange from '../../../hooks/useChildrenChange';

import { getBackdropStyle, getCanvasStyle } from '../../../editor/blocks/EmailLayout/EmailLayoutReader';

import { EmailLayoutProps } from './EmailLayoutPropsSchema';

export default function EmailLayoutEditor(props: EmailLayoutProps) {
  const childrenIds = props.childrenIds ?? [];

  const buildData = useCallback(
    (data: Record<string, unknown>, ids: string[]) => ({ ...data, childrenIds: ids }),
    [],
  );
  const onChildrenChange = useChildrenChange('EmailLayout', buildData);

  return (
    <div
      className="acym-email-wrapper acym-email-backdrop"
      // Clicking the backdrop selects the layout itself, which is the only way to reach
      // EmailLayoutSidebarPanel — the root block is deliberately not wrapped in EditorBlockWrapper,
      // so it has no hover toolbar of its own.
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          setSelectedBlockId('root');
        }
      }}
      style={{
        backgroundColor: props.backdropColor ?? EMAIL_LAYOUT_DEFAULTS.backdropColor,
        ...getBackdropStyle(props),
        color: props.textColor ?? EMAIL_LAYOUT_DEFAULTS.textColor,
        fontFamily: getFontFamily(props.fontFamily),
        fontSize: '16px',
        fontWeight: '400',
        letterSpacing: '0.15008px',
        lineHeight: '1.5',
        margin: '0',
        width: '100%',
        minHeight: '100%',
      }}
    >
      <table
        className="acym-email-canvas"
        align="center"
        width="100%"
        style={{
          margin: '0 auto',
          maxWidth: `${EMAIL_CANVAS_WIDTH}px`,
          backgroundColor: props.canvasColor ?? EMAIL_LAYOUT_DEFAULTS.canvasColor,
          borderRadius: props.borderRadius ?? undefined,
          border: (() => {
            const v = props.borderColor;
            if (!v) {
              return undefined;
            }
            return `1px solid ${v}`;
          })(),
          ...getCanvasStyle(props),
        }}
        role="presentation"
        cellSpacing="0"
        cellPadding="0"
        border={0}
      >
        <tbody>
          <tr style={{ width: '100%' }}>
            <td>
              <EditorChildrenIds childrenIds={childrenIds} onChange={onChildrenChange} />
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
