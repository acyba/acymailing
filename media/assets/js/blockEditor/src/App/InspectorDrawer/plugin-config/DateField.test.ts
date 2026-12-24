import { describe, expect, it } from 'vitest';

import { buildRelativeDate, parseDateValue, reshapeRelativeDate } from './DateField';

// date_picker.js writes "[time]-86400" or a unix timestamp, acym_replaceDate() reads both back
describe('parseDateValue', () => {
  it('reads a bare [time] with the add-on direction', () => {
    expect(parseDateValue('[time]', '+')).toEqual({ isRelative: true, operator: '+', amount: 0, unit: 60 });
    expect(parseDateValue('', '-')).toEqual({ isRelative: true, operator: '-', amount: 0, unit: 60 });
  });

  it('picks the largest unit that divides evenly, like the WYSID popup', () => {
    expect(parseDateValue('[time]-86400', '+')).toEqual({ isRelative: true, operator: '-', amount: 1, unit: 86400 });
    expect(parseDateValue('[time]+7200', '-')).toEqual({ isRelative: true, operator: '+', amount: 2, unit: 3600 });
    expect(parseDateValue('[time]-900', '-')).toEqual({ isRelative: true, operator: '-', amount: 15, unit: 60 });
    expect(parseDateValue('[time]-90', '-')).toEqual({ isRelative: true, operator: '-', amount: 1.5, unit: 60 });
  });

  it('treats a timestamp as a specific date', () => {
    expect(parseDateValue('1696512000', '-').isRelative).toBe(false);
  });
});

describe('buildRelativeDate', () => {
  it('round-trips every relative shape', () => {
    const shapes = ['[time]', '[time]-86400', '[time]+7200', '[time]-900'];
    shapes.forEach((shape) => {
      const { operator, amount, unit } = parseDateValue(shape, '-');
      expect(buildRelativeDate(amount, unit, operator)).toBe(shape);
    });
  });

  it('drops the operator when there is no offset', () => {
    expect(buildRelativeDate(0, 86400, '+')).toBe('[time]');
    expect(buildRelativeDate(-3, 60, '-')).toBe('[time]');
  });
});

// An empty date is no filter at all, "[time]" filters on now: picking a unit or a direction must not switch it on
describe('reshapeRelativeDate', () => {
  it('leaves an empty field empty', () => {
    expect(reshapeRelativeDate('', 3600, '+')).toBe('');
  });

  it('reshapes an existing offset', () => {
    expect(reshapeRelativeDate('[time]-86400', 3600, '+')).toBe('[time]+3600');
    expect(reshapeRelativeDate('[time]', 86400, '+')).toBe('[time]');
  });

  it('leaves a specific date alone', () => {
    expect(reshapeRelativeDate('1696512000', 3600, '+')).toBe('1696512000');
  });
});
