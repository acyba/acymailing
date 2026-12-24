import React, { createContext, useContext, useId, useState } from 'react';

type Group = { openId: string | null | undefined; setOpenId: (id: string | null) => void };

const SectionGroupContext = createContext<Group | null>(null);

// The sections of a group open one at a time, so a long panel does not have to be scrolled through. Until
// the user clicks one (openId undefined), each section keeps its defaultOpen.
export function SectionGroup({ children }: { children: React.ReactNode }) {
  const [openId, setOpenId] = useState<string | null | undefined>(undefined);

  return <SectionGroupContext.Provider value={{ openId, setOpenId }}>{children}</SectionGroupContext.Provider>;
}

// Outside a group, the section opens and closes on its own
export function useSectionOpen(defaultOpen: boolean): [boolean, () => void] {
  const id = useId();
  const group = useContext(SectionGroupContext);
  const [localOpen, setLocalOpen] = useState(defaultOpen);

  if (!group) return [localOpen, () => setLocalOpen(!localOpen)];

  const open = group.openId === undefined ? defaultOpen : group.openId === id;
  return [open, () => group.setOpenId(open ? null : id)];
}
