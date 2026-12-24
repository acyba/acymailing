import React, { useState } from 'react';
import { IconButton, Popover } from '@mui/material';

import { useShadowRoot } from '@/ShadowRootContext';
import { saveSelection, clearSavedSelection } from '@/utils/editableSelection';
import Picker from '../inputs/ColorInput/Picker';

type Props = {
  title: string;
  icon: React.ReactNode;
  onPick: (color: string) => void;
};

export default function InlineColorButton({ title, icon, onPick }: Props) {
  const containerElement = useShadowRoot();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  const open = (e: React.MouseEvent<HTMLButtonElement>) => {
    saveSelection();
    setAnchorEl(e.currentTarget);
  };

  const close = () => {
    setAnchorEl(null);
    clearSavedSelection();
  };

  return (
    <>
      <IconButton size="small" title={title} onMouseDown={(e) => e.preventDefault()} onClick={open}>
        {icon}
      </IconButton>
      <Popover
        open={Boolean(anchorEl)}
        anchorEl={anchorEl}
        onClose={close}
        container={() => containerElement}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        disableAutoFocus
        disableEnforceFocus
        disableRestoreFocus
      >
        <Picker value="" onChange={onPick} />
      </Popover>
    </>
  );
}
