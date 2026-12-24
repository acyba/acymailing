import React, { useState } from 'react';

import { AddOutlined, CloseOutlined } from '@mui/icons-material';
import { ButtonBase, InputLabel, Menu, Stack } from '@mui/material';

import { useShadowRoot } from '@/ShadowRootContext';
import Picker from './Picker';

const BUTTON_SX = {
  border: '1px solid',
  borderColor: 'cadet.400',
  width: 32,
  height: 32,
  borderRadius: '4px',
  bgcolor: 'background.paper',
};

type Props =
  | {
      nullable: true;
      label: string;
      onChange: (value: string | null) => void;
      defaultValue: string | null;
      defaultColor?: string;
    }
  | {
      nullable: false;
      label: string;
      onChange: (value: string) => void;
      defaultValue: string;
      defaultColor?: string;
    };
export default function ColorInput({ label, defaultValue, onChange, nullable, defaultColor }: Props) {
  const containerElement = useShadowRoot();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const handleClickOpen = (event: React.MouseEvent<HTMLButtonElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const renderResetButton = () => {
    if (!nullable) {
      return null;
    }
    if (typeof defaultValue !== 'string' || defaultValue.trim().length === 0) {
      return null;
    }
    if (defaultColor !== undefined && defaultValue === defaultColor) {
      return null;
    }
    return (
      <ButtonBase
        aria-label={t('ACYM_CLEAR_COLOR')}
        onClick={() => {
          onChange(null);
        }}
      >
        <CloseOutlined fontSize="small" sx={{ color: 'grey.600' }} />
      </ButtonBase>
    );
  };

  const renderOpenButton = () => {
    if (defaultValue) {
      return <ButtonBase onClick={handleClickOpen} aria-label={label} sx={{ ...BUTTON_SX, bgcolor: defaultValue }} />;
    }
    return (
      <ButtonBase onClick={handleClickOpen} aria-label={label} sx={{ ...BUTTON_SX }}>
        <AddOutlined fontSize="small" />
      </ButtonBase>
    );
  };

  return (
    <Stack alignItems="flex-start">
      <InputLabel sx={{ mb: 0.5 }}>{label}</InputLabel>
      <Stack direction="row" spacing={1}>
        {renderOpenButton()}
        {renderResetButton()}
      </Stack>
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={() => setAnchorEl(null)}
        container={() => containerElement}
        MenuListProps={{
          sx: { height: 'auto', padding: 0 },
        }}
      >
        <Picker
          value={defaultValue || ''}
          onChange={(v) => {
            onChange(v);
          }}
        />
      </Menu>
    </Stack>
  );
}
