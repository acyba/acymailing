import { describe, expect, it } from 'vitest';

import '../i18n/t';
import { TEditorConfiguration } from '../documents/editor/core';
import { validateDocument } from './validateDocument';

const doc = (blocks: Record<string, unknown>, childrenIds: string[]): TEditorConfiguration =>
  ({
    root: { type: 'EmailLayout', data: { childrenIds } },
    ...blocks,
  }) as unknown as TEditorConfiguration;

describe('validateDocument', () => {
  it('accepts complete blocks', () => {
    const document = doc(
      {
        img: { type: 'Image', data: { props: { url: 'https://site/a.png' } } },
        btn: { type: 'Button', data: { props: { text: 'Go', url: 'https://site' } } },
        unsub: { type: 'Button', data: { props: { text: 'Unsubscribe', buttonType: 'unsubscribe' } } },
        txt: { type: 'Text', data: { props: { text: 'See <a href="https://site">here</a>' } } },
      },
      ['img', 'btn', 'unsub', 'txt'],
    );

    expect(validateDocument(document)).toEqual([]);
  });

  it('reports incomplete blocks, nested ones included', () => {
    const document = doc(
      {
        box: { type: 'Container', data: { props: { childrenIds: ['img', 'btn'] } } },
        img: { type: 'Image', data: { props: { url: ' ' } } },
        btn: { type: 'Button', data: { props: { text: 'Go', url: '' } } },
        vid: { type: 'Video', data: { props: { videoUrl: '' } } },
        txt: { type: 'Heading', data: { props: { text: 'A <a href="#">link</a>' } } },
      },
      ['box', 'vid', 'txt'],
    );

    expect(validateDocument(document).map((issue) => issue.blockId)).toEqual(['img', 'btn', 'vid', 'txt']);
  });

  it('warns about a video that got no thumbnail, which the email would not show', () => {
    const document = doc({ vid: { type: 'Video', data: { props: { videoUrl: 'https://example.org/unsupported' } } } }, ['vid']);

    expect(validateDocument(document).map((issue) => issue.blockId)).toEqual(['vid']);
  });

  it('ignores blocks that are not reachable from the root', () => {
    const document = doc({ orphan: { type: 'Image', data: { props: { url: '' } } } }, []);

    expect(validateDocument(document)).toEqual([]);
  });
});
