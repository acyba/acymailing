import React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react-dom/test-utils';
import { afterEach, describe, expect, it } from 'vitest';

import { SectionGroup, useSectionOpen } from './sectionGroup';

function Section({ name, defaultOpen = false }: { name: string; defaultOpen?: boolean }) {
  const [open, toggle] = useSectionOpen(defaultOpen);
  return <button data-name={name} data-open={open} onClick={toggle} />;
}

let container: HTMLDivElement;

function render(element: React.ReactElement) {
  container = document.createElement('div');
  document.body.appendChild(container);
  act(() => createRoot(container).render(element));
}

const openSections = () => Array.from(container.querySelectorAll('[data-open="true"]')).map((el) => el.getAttribute('data-name'));
const click = (name: string) => act(() => (container.querySelector(`[data-name="${name}"]`) as HTMLElement).click());

afterEach(() => container.remove());

describe('section group (B-034)', () => {
  const sections = (
    <SectionGroup>
      <Section name="a" defaultOpen />
      <Section name="b" />
      <Section name="c" />
    </SectionGroup>
  );

  it('starts with the sections open by default (B-019)', () => {
    render(sections);
    expect(openSections()).toEqual(['a']);
  });

  it('closes the others when one opens', () => {
    render(sections);
    click('b');
    expect(openSections()).toEqual(['b']);
    click('c');
    expect(openSections()).toEqual(['c']);
  });

  it('closes everything when the open one is clicked', () => {
    render(sections);
    click('a');
    expect(openSections()).toEqual([]);
  });

  it('leaves a section outside a group on its own', () => {
    render(<><Section name="a" defaultOpen /><Section name="b" /></>);
    click('b');
    expect(openSections()).toEqual(['a', 'b']);
  });
});
