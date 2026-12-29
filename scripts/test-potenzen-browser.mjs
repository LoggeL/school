/** Run against the local site or set BASE_URL to test a deployment. */
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';

const custom = process.env.PLAYWRIGHT_MODULE;
const {chromium} = await import(custom ? pathToFileURL(custom).href : 'playwright');
const baseURL = process.env.BASE_URL || 'http://127.0.0.1:8768';
const route = '/nachhilfe-potenzen-ueben/';
// Include decimal commas, equivalent fractions and the typographic minus sign.
const basis = {
  id: 'basis', groups: [6, 6, 6],
  answers: ['16', '1', '0,0625', '7', '2', '6', '5', '6', '4', '2/6', '9', '3', '32', '12', '25', '0,04', '1', '2'],
  mistakes: ['8', '0', '-16', '10', '14', '5', '6', '5', '10', '−3', '-9', '5', '5', '32', '2', '25', '9', '1']
};
const extra = {
  id: 'extra', groups: [8, 4],
  answers: ['2 / 8', '9', '−2', '8.5', '9/4', '1/7', '0,75', '-7', '1/3', '10', '-2', '5'],
  mistakes: ['-0,25', '2', '-3', '4', '4/9', '-1', '12', '-4', '3', '20', '−6', '3']
};

const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.BROWSER_EXECUTABLE,
  args: ['--mute-audio', '--disable-audio-output']
});

async function selectRound(page, id) {
  const link = page.locator('#rounds a[href="#' + id + '"]');
  await link.click();
  await page.locator('#rounds [aria-current][href="#' + id + '"]').waitFor();
}

async function submit(page, text) {
  const input = page.locator('#answer');
  await input.fill(text);
  await input.press('Enter');
}

async function reset(page) {
  page.once('dialog', dialog => dialog.accept());
  await page.locator('#reset').click();
  assert.equal(await page.locator('#picker .done').count(), 0);
}

async function solveRound(page, {id, groups, answers, mistakes}) {
  const numbers = page.locator('#picker button');
  const input = page.locator('#answer');
  const summary = page.locator('#help summary');
  assert.equal(await numbers.count(), answers.length);
  assert.equal(await page.locator('#progress').getAttribute('max'), String(answers.length));
  assert.deepEqual(await page.locator('#picker section').evaluateAll(gs => gs.map(g => g.querySelectorAll('button').length)), groups);
  for (const [i, value] of answers.entries()) {
    const task = id + '-' + (i + 1);
    const label = page.viewportSize().width + 'px, ' + task;
    assert.equal(await numbers.nth(i).getAttribute('aria-current'), 'step', label);
    assert.equal(await page.locator('#help details[open]').count(), 0, label);
    await submit(page, mistakes[i]);
    assert.equal(await input.getAttribute('aria-invalid'), 'true', label);
    assert.equal(await page.locator('#feedback').textContent(), await page.locator('#' + task).getAttribute('data-note'), label);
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
    await submit(page, value);
    assert.equal(await page.locator('#picker .done').count(), i + 1, label);
    assert.equal(await input.getAttribute('aria-invalid'), null, label);
    if (i + 1 < answers.length) await page.locator('#next').click();
  }
  assert.equal(await page.locator('#count').textContent(), 'Alle ' + answers.length + ' gelöst!');
  await page.reload();
  assert.equal(await input.inputValue(), answers.at(-1));
  assert.equal(await page.locator('#picker .done').count(), answers.length);
  await page.locator('#previous').click();
  assert.equal(await input.inputValue(), answers.at(-2));
  await page.emulateMedia({media:'print'});
  assert.equal(await page.locator('#sheet article:visible').count(), answers.length);
  assert.equal(await page.locator('#' + id + ' article:visible').count(), answers.length);
  assert.equal(await page.locator('details:visible, input:visible, #rounds:visible').count(), 0);
  await page.emulateMedia({media:'screen'});
}

async function run(width) {
  const page = await browser.newPage({baseURL, viewport:{width, height:850}});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.status() >= 400) errors.push(r.url()); });
  page.setDefaultTimeout(7500);
  await page.goto('/#mathematik');
  await page.locator('#mathematik .card[href="' + route + '"]').click();
  await page.waitForURL('**' + route);
  assert.equal(await page.locator('#rounds [aria-current]').getAttribute('href'), '#basis');
  for (const invalid of ['', '1/0', '16a', '1 6', '16,000000000000000001', '16/1/1']) {
    await submit(page, invalid);
    assert.equal(await page.locator('#answer').getAttribute('aria-invalid'), 'true', invalid);
  }
  await solveRound(page, basis);
  await selectRound(page, 'extra');
  await solveRound(page, extra);
  await reset(page);
  await selectRound(page, 'basis');
  await page.reload();
  assert.equal(await page.locator('#picker .done').count(), basis.answers.length);
  await reset(page);
  await page.locator('#picker button').last().click();
  await page.locator('#next').click();
  assert.equal(await page.locator('#picker button').first().getAttribute('aria-current'), 'step');
  assert.equal(await page.locator('#rounds [aria-current]').getAttribute('href'), '#basis');
  assert.deepEqual(errors, []);
  await page.close();
  console.log('PASS', baseURL, width + 'px: 18 + 12 exercises, hints, validation, solutions, saved progress, print, separate resets');
}

async function checkLegacy() {
  const page = await browser.newPage({baseURL});
  const old = [...basis.answers.slice(0, 6), ...extra.answers];
  await page.goto(route);
  await page.evaluate(values => localStorage.setItem('school.potenzen.2.3.v1', JSON.stringify(values)), old);
  await page.reload();
  assert.equal(await page.locator('#count').textContent(), '6 von 18 gelöst');
  assert.equal(await page.locator('#counter').textContent(), 'Aufgabe 7 von 18');
  assert.equal(await page.locator('#answer').inputValue(), '');
  await submit(page, '5');
  for (const [index, value] of old.entries()) {
    await page.goto(route + '#aufgabe-' + (index + 1));
    const id = index < 6 ? 'basis-' + (index + 1) : 'extra-' + (index - 5);
    await page.waitForURL('**#' + id);
    assert.equal(await page.locator('#answer').inputValue(), value, id);
  }
  assert.equal(await page.locator('#picker .done').count(), 12);
  await reset(page);
  await page.reload();
  assert.equal(await page.locator('#picker .done').count(), 0);
  await selectRound(page, 'basis');
  assert.equal(await page.locator('#count').textContent(), '7 von 18 gelöst');
  await page.close();
  console.log('PASS', baseURL, 'old progress, all 18 legacy links and independent reset');
}

async function checkNoScript() {
  const page = await browser.newPage({baseURL, javaScriptEnabled:false, viewport:{width:320, height:850}});
  await page.goto(route);
  assert.equal(await page.locator('#desk').isVisible(), false);
  assert.equal(await page.locator('#sheet article:visible').count(), 30);
  await page.locator('#basis-16 summary').last().click();
  assert.ok(await page.locator('#basis-16 ol').isVisible());
  await page.close();
  console.log('PASS', baseURL, 'worksheets without JavaScript');
}

try {
  await Promise.all([...[320, 390, 1440].map(run), checkLegacy(), checkNoScript()]);
} finally {
  await browser.close();
}
