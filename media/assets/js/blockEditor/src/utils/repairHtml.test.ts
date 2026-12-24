import { describe, expect, it } from 'vitest';

import { isBrokenHtml, repairHtml } from './repairHtml';

describe('repairHtml', () => {
  it('closes what was left open, so the rest of the email is not swallowed', () => {
    expect(repairHtml('<div><table><tr><td>Hi')).toBe('<div><table><tbody><tr><td>Hi</td></tr></tbody></table></div>');
    expect(repairHtml('<b>bold <i>both</b> text</i>')).not.toMatch(/<\/b> text<\/i>/);
    expect(repairHtml('<p>cut <a href="x"')).toBe('<p>cut </p>');
  });

  it('drops a closing tag that closes nothing', () => {
    expect(repairHtml('<p>text</p></div>')).toBe('<p>text</p>');
  });

  it('leaves valid HTML exactly as typed', () => {
    const valid = [
      '<table role="presentation" width=100%><tr><td>A &amp; B</td></tr></table>',
      '<p>line<br>next<img src=x.png alt="">{subtag:name}</p>',
      '<!--[if mso]><table><tr><td><![endif]--><div>x</div><!--[if mso]></td></tr></table><![endif]-->',
      '<DIV Class="a"><SPAN>upper</SPAN></DIV>',
      '<br/><hr />',
    ];
    for (const html of valid) {
      expect(isBrokenHtml(html)).toBe(false);
      expect(repairHtml(html)).toBe(html);
    }
  });
});
