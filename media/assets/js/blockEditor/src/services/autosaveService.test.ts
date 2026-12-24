import { describe, expect, it } from 'vitest';

import { inWriteOrder } from './autosaveService';

describe('inWriteOrder', () => {
  it('starts each write once the previous one is done, even if it failed', async () => {
    const events: string[] = [];
    let releaseAutosave!: () => void;

    const autosave = inWriteOrder(async () => {
      events.push('autosave start');
      await new Promise<void>((resolve) => (releaseAutosave = resolve));
      events.push('autosave end');
      throw new Error('refused');
    });
    const save = inWriteOrder(async () => {
      events.push('save');
      return 42;
    });

    await Promise.resolve();
    releaseAutosave();

    await expect(autosave).rejects.toThrow('refused');
    await expect(save).resolves.toBe(42);
    expect(events).toEqual(['autosave start', 'autosave end', 'save']);
  });
});
