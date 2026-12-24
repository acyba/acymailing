import React from 'react';

import { ExpandMoreOutlined } from '@mui/icons-material';
import { Box, ButtonBase, Collapse, Stack, Typography } from '@mui/material';

import { SectionGroup, useSectionOpen } from './sectionGroup';

export function blockTitle(blockKey: string): string {
  return t('ACYM_X_BLOCK').replace('%s', t(blockKey));
}

type SidebarPanelProps = {
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
};
// Only the first section of a tab starts open: a block panel is alone in its tab, the tabs with several (E-mail,
// Configure) close all but the first. The dark line keeps where a section starts visible once several are open.
export default function BaseSidebarPanel({ title, defaultOpen = true, children }: SidebarPanelProps) {
  const [open, toggle] = useSectionOpen(defaultOpen);

  return (
    <Box px={2} py={1.5} sx={{ borderTop: 2, borderColor: 'text.primary' }}>
      <ButtonBase
        aria-expanded={open}
        onClick={toggle}
        sx={{ width: '100%', justifyContent: 'space-between' }}
      >
        <Typography variant="overline" color="text.primary" sx={{ display: 'block', fontSize: 14, fontWeight: 700, letterSpacing: '0.03em' }}>
          {title}
        </Typography>
        <ExpandMoreOutlined
          fontSize="small"
          sx={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}
        />
      </ButtonBase>
      <Collapse in={open}>
        <Stack spacing={2.5} mt={1.5} mb={0.5}>
          <SectionGroup>{children}</SectionGroup>
        </Stack>
      </Collapse>
    </Box>
  );
}
