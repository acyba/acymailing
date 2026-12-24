import React from 'react';

import { Box, Button, SxProps, Typography } from '@mui/material';

type BlockMenuButtonProps = {
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
};

const BUTTON_SX: SxProps = {
  m: 0.5,
  p: 1,
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
  textAlign: 'center',
  lineHeight: 1.2,
  color: 'brand.navy',
  bgcolor: 'brand.lightBlue',
  borderRadius: 1.5,
  '&:hover': { bgcolor: 'brand.lightBlue', filter: 'brightness(0.95)' },
};
const ICON_SX: SxProps = { mb: 0.5, display: 'flex', justifyContent: 'center' };

export default function BlockTypeButton({ label, icon, onClick, disabled }: BlockMenuButtonProps) {
  return (
    <Button
      sx={BUTTON_SX}
      disabled={disabled}
      onClick={(ev) => {
        ev.stopPropagation();
        onClick();
      }}
    >
      <Box sx={ICON_SX}>{icon}</Box>
      <Typography variant="body2">{label}</Typography>
    </Button>
  );
}
