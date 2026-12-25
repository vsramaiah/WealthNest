import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('app style element IDs are unique', async () => {
  const html=await readFile(new URL('../wealthnest-app.html',import.meta.url),'utf8');
  const ids=[...html.matchAll(/<style\b[^>]*\bid="([^"]+)"/g)].map(match=>match[1]);
  assert.equal(new Set(ids).size,ids.length,'duplicate style ID found');
});

test('incoming transaction types use the incoming-amount color', async () => {
  const css=await readFile(new URL('../css/styles.css',import.meta.url),'utf8');
  const greenRule=css.split(/\r?\n/).find(line=>line.includes('.transaction-type-label[data-type="Buy"]'))||'';
  for(const type of ['Contribution','Maturity','Rent'])assert.ok(greenRule.includes(`.transaction-type-label[data-type="${type}"]`),`${type} has the incoming green color`);
});

test('shared palette colors are defined centrally and reused through CSS variables', async () => {
  const tokens=await readFile(new URL('../css/tokens.css',import.meta.url),'utf8');
  const styles=await readFile(new URL('../css/styles.css',import.meta.url),'utf8');
  const root=tokens.match(/:root\s*\{([^}]*)\}/)?.[1]||'';
  const sharedColors={
    '--color-white':'#FFFFFF','--color-surface':'#F2F8F6','--color-surface-muted':'#EDF7F5',
    '--color-border':'#D4E2DD','--color-ink':'#232B38','--color-muted':'#464555',
    '--color-brand':'#00B86B','--color-brand-deep':'#007A47','--color-brand-bright':'#38D456',
    '--color-accent':'#FF9500','--color-danger':'#BA1A1A','--color-negative':'#E11D48',
    '--color-info':'#00B2FF','--color-positive-amount':'#34C759','--color-accent-container':'#FFF4E5','--color-danger-container':'#FCE2E2',
  };
  for(const [token,color] of Object.entries(sharedColors)){
    assert.match(root,new RegExp(`${token}\\s*:\\s*${color}`),`${token} is defined in :root`);
    assert.match(styles,new RegExp(`var\\(${token}\\)`),`${token} is reused in app styles`);
    assert.doesNotMatch(styles,new RegExp(`(?<![0-9a-f])${color}(?![0-9a-f])`,'i'),`${color} is not duplicated outside :root`);
  }
});
