import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PORTFOLIO_COPY } from '../src/portfolio-copy';

const routes = ['index.html', 'dualcue/index.html', 'craigquant/index.html', 'reader.html', 'faq.html', 'privacy.html', 'toeic/index.html', 'toeic/practice/index.html', 'toeic/app/index.html', 'toeic/feedback/index.html', 'toeic/privacy/index.html', 'toeic-translation/index.html', 'toefl-translation/index.html', 'ielts-translation/index.html', 'wset/index.html', 'wset/privacy/index.html', 'velvetdawn/index.html', 'velvetdawn/privacy/index.html'];

describe('OneStep Studio brand', () => {
  it('leaves no former studio name on any public route', () => {
    for (const route of routes) expect(readFileSync(route, 'utf8'), route).not.toMatch(/craigtec/i);
  });

  it('uses 步步工作室 in Traditional Chinese and OneStep Studio elsewhere', () => {
    expect(PORTFOLIO_COPY['zh-TW']['about.body']).toContain('步步工作室');
    expect(PORTFOLIO_COPY.ja['about.body']).toContain('OneStep Studio');
    expect(PORTFOLIO_COPY.ko['about.body']).toContain('OneStep Studio');
  });
});
