/** Run against the local site or set BASE_URL to test a deployment. */
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';

const custom = process.env.PLAYWRIGHT_MODULE;
const {chromium} = await import(custom ? pathToFileURL(custom).href : 'playwright');
const baseURL = process.env.BASE_URL || 'http://127.0.0.1:8768';
const route = '/nachhilfe-potenzen-ueben/';
// Include decimal commas, equivalent fractions and the typographic minus sign.
const answers = ['16', '1', '0,0625', '7', '2', '6', '2 / 8', '9', '−2', '8.5', '9/4',
  '1/7', '0,75', '-7', '1/3', '10', '-2', '5'];
const mistakes = ['8', '0', '-16', '10', '14', '5', '-0,25', '2', '-3', '4', '4/9',
  '-1', '12', '-4', '3', '20', '−6', '3'];

const browser = await chromium.launch({headless:true, args:['--mute-audio', '--disable-audio-output']});
async function run(width) {
  const page = await browser.newPage({baseURL, viewport:{width, height:850}});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.status() >= 400) errors.push(r.url()); });
  page.setDefaultTimeout(7500);
  await page.goto('/#mathematik');
  await page.locator('#mathematik .card[href="' + route + '"]').click();
  await page.waitForURL('**' + route);
  const numbers = page.locator('#picker button');
  const input = page.locator('#answer');
  const summary = page.locator('#help summary');
  const submit = async text => {
    await input.fill(text);
    await input.press('Enter');
  };
  assert.equal(await numbers.count(), 18);
  assert.deepEqual(await page.locator('#picker section').evaluateAll(gs => gs.map(g => g.querySelectorAll('button').length)), [6, 8, 4]);
  for (const invalid of ['', '1/0', '16a', '1 6', '16,000000000000000001', '16/1/1']) {
    await submit(invalid);
    assert.equal(await input.getAttribute('aria-invalid'), 'true', invalid);
  }
  for (const [i, value] of answers.entries()) {
    const label = width + 'px, task ' + (i + 1);
    assert.equal(await numbers.nth(i).getAttribute('aria-current'), 'step', label);
    assert.equal(await page.locator('#help details[open]').count(), 0, label);
    await submit(mistakes[i]);
    assert.equal(await input.getAttribute('aria-invalid'), 'true', label);
    assert.ok((await page.locator('#feedback').textContent()).length > 0, label);
    assert.equal(await page.locator('#picker .done').count(), i, label);
    await summary.first().click();
    assert.equal(await page.locator('#help ol').isVisible(), false, label);
    await summary.last().click();
    assert.ok(await page.locator('#help ol').isVisible(), label);
    assert.ok(await page.evaluate(() => {
      const area = document.querySelector('#question').getBoundingClientRect();
      const formula = document.querySelector('#question .formula').getBoundingClientRect();
      return document.documentElement.scrollWidth <= innerWidth && formula.left >= area.left && formula.right <= area.right;
    }), label + ' overflow');
    await submit(value);
    assert.equal(await page.locator('#picker .done').count(), i + 1, label);
    assert.equal(await input.getAttribute('aria-invalid'), null, label);
    if (i + 1 < answers.length) await page.locator('#next').click();
  }
  await page.reload();
  assert.equal(await input.inputValue(), '5');
  assert.equal(await page.locator('#picker .done').count(), 18);
  await page.locator('#previous').click();
  assert.equal(await input.inputValue(), '-2');
  await page.emulateMedia({media:'print'});
  assert.equal(await page.locator('#sheet article:visible').count(), 18);
  assert.equal(await page.locator('details:visible, input:visible').count(), 0);
  await page.emulateMedia({media:'screen'});
  page.once('dialog', dialog => dialog.accept());
  await page.locator('#reset').click();
  assert.equal(await page.locator('#picker .done').count(), 0);
  await numbers.last().click();
  await page.locator('#next').click();
  assert.equal(await numbers.first().getAttribute('aria-current'), 'step');
  assert.deepEqual(errors, []);
  await page.close();
  console.log('PASS', baseURL, width + 'px: 18 exercises, hints, validation, solutions, saved progress, print, reset');
}
try {
  await Promise.all([320, 390, 1440].map(run));
} finally {
  await browser.close();
}
