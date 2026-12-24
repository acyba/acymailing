import React from 'react';

import { Box, Collapse, Stack, Typography } from '@mui/material';
import { ExpandMore } from '@mui/icons-material';

import { useSectionOpen } from './sectionGroup';

type SidebarSectionProps = {
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
};

// Groups the settings of a block by what they do (content, layout, style), so a long panel reads as three
// short lists instead of one column of twenty controls. Closed by default: each panel opens its first section only.
export default function SidebarSection({ title, defaultOpen = false, children }: SidebarSectionProps) {
  const [open, toggle] = useSectionOpen(defaultOpen);

  return (
    <Box sx={{ borderTop: 1, borderColor: 'text.secondary' }}>
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        role="button"
        tabIndex={0}
        aria-expanded={open}
        onClick={toggle}
        onKeyDown={(e) => {
          if (e.key !== 'Enter' && e.key !== ' ') return;
          e.preventDefault();
          toggle();
        }}
        sx={{ cursor: 'pointer', userSelect: 'none', pt: 1, pb: 0.25 }}
      >
        <Typography variant="caption" color="text.primary" sx={{ fontWeight: 700, textTransform: 'uppercase' }}>
          {title}
        </Typography>
        <ExpandMore
          fontSize="small"
          sx={{ color: 'text.primary', transform: open ? 'none' : 'rotate(-90deg)', transition: 'transform .2s' }}
        />
      </Stack>
      <Collapse in={open}>
        <Stack spacing={2.5} pt={1.5} pb={1}>
          {children}
        </Stack>
      </Collapse>
    </Box>
  );
}
