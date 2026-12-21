'use strict';

const $ = selector => document.querySelector(selector);
const tasks = [...document.querySelectorAll('#sheet article')];
const groups = [...document.querySelectorAll('#sheet section')];
const storageKey = 'school.potenzen.2.3.v1';
const answer = $('#answer');
const check = $('#check');
const feedback = $('#feedback');
const next = $('#next');
const drafts = [];
const buttons = [];

// Compare fractions exactly, even when pupils use decimal commas or leave them unreduced.
function fraction(value) {
  const parts = value.replaceAll('−', '-').replaceAll(',', '.').split('/');
  if (parts.length > 2) return null;
  function decimal(part) {
    const s = part.trim();
    if (!/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(s)) return null;
    return [BigInt(s.replace('.', '')), 10n ** BigInt(s.split('.')[1]?.length || 0)];
  }
  const top = decimal(parts[0]);
  const bottom = decimal(parts[1] ?? '1');
  if (!top || !bottom || bottom[0] === 0n) return null;
  return [top[0] * bottom[1], top[1] * bottom[0]];
}

function matches(input, expected) {
  const a = fraction(input);
  const b = fraction(expected);
  return a && b && a[0] * b[1] === b[0] * a[1];
}

function restore() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    return tasks.map((task, i) => {
      const value = saved?.[i];
      return typeof value === 'string' && value.length <= answer.maxLength &&
        matches(value, task.dataset.answer) ? value : '';
    });
  } catch {
    return tasks.map(() => '');
  }
}

const solved = restore();
function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(solved));
    $('#save-note').textContent = 'Auf diesem Gerät gespeichert';
  } catch {
    $('#save-note').textContent = 'Nur in diesem Tab gespeichert';
  }
}

for (const [level, group] of groups.entries()) {
  const section = document.createElement('section');
  section.dataset.level = level;
  const title = group.querySelector('h2').cloneNode(true);
  section.append(title);
  for (const task of group.querySelectorAll('article')) {
    const index = buttons.length;
    const button = document.createElement('button');
    button.textContent = index + 1;
    button.addEventListener('click', () => show(index));
    buttons.push(button);
    section.append(button);
  }
  $('#picker').append(section);
}

function nextIndex() {
  if (current + 1 < tasks.length) return current + 1;
  const firstOpen = solved.findIndex(value => !value);
  return firstOpen >= 0 && firstOpen < current ? firstOpen : 0;
}

function progress() {
  const count = solved.filter(Boolean).length;
  $('#progress').max = tasks.length;
  $('#progress').value = count;
  $('#count').textContent = count === tasks.length ? 'Alle ' + count + ' gelöst!' : count + ' von ' + tasks.length + ' gelöst';
  $('#reset').disabled = count === 0 && !drafts.some(Boolean);
  buttons.forEach((button, i) => {
    button.classList.toggle('done', !!solved[i]);
    button.setAttribute('aria-label', 'Aufgabe ' + (i + 1) + (solved[i] ? ', gelöst' : ''));
    if (i === current) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
  });
  const last = current === tasks.length - 1;
  $('#previous').disabled = current === 0;
  next.firstElementChild.textContent = last ? 'Zu Aufgabe ' + (nextIndex() + 1) : 'Weiter';
  next.classList.toggle('primary', !!solved[current]);
}

function markCorrect() {
  answer.readOnly = true;
  check.querySelector('button').disabled = true;
  check.querySelector('button').textContent = '✓ Richtig';
  $('#format').hidden = true;
  feedback.textContent = solved.every(Boolean)
    ? 'Geschafft! Du hast alle ' + tasks.length + ' Aufgaben gelöst.'
    : 'Du hast ' + solved.filter(Boolean).length + ' von ' + tasks.length + ' Aufgaben gelöst.';
  answer.removeAttribute('aria-invalid');
}

function show(index, initial = false) {
  current = index;
  const task = tasks[index];
  const level = groups.indexOf(task.parentElement);
  $('#counter').textContent = 'Aufgabe ' + (index + 1) + ' von ' + tasks.length;
  $('#level').dataset.level = level;
  $('#level').textContent = groups[level].querySelector('h2').textContent;
  $('#question').replaceChildren(task.querySelector('.problem').cloneNode(true));
  $('#help').replaceChildren(...Array.from(task.querySelectorAll('details'), d => d.cloneNode(true)));

  const exponent = !!task.querySelector('sup i');
  answer.placeholder = exponent ? 'Exponent' : task.dataset.target || 'Dein Ergebnis';
  check.querySelector('label').textContent = answer.placeholder + ' für Aufgabe ' + (index + 1);
  answer.value = solved[index] || drafts[index] || '';
  answer.readOnly = false;
  answer.removeAttribute('aria-invalid');
  check.querySelector('button').disabled = false;
  check.querySelector('button').textContent = 'Prüfen';
  $('#format').hidden = false;
  $('#format').textContent = exponent ? 'Gib nur den fehlenden Exponenten ein.'
    : task.dataset.target ? 'Gib nur den Wert für n ein.' : 'Bruch oder Zahl, z. B. 3/5 oder 0,6';
  feedback.textContent = '';
  if (solved[index]) markCorrect();
  progress();
  if (!initial) {
    history.replaceState(null, '', '#aufgabe-' + (current + 1));
    $('#counter').focus({preventScroll: true});
    const card = $('.exercise').getBoundingClientRect();
    if (card.top < 0 || card.bottom > innerHeight) $('.exercise').scrollIntoView();
  }
}

answer.addEventListener('input', () => {
  drafts[current] = answer.value;
  feedback.textContent = '';
  answer.removeAttribute('aria-invalid');
  $('#reset').disabled = !drafts.some(Boolean) && !solved.some(Boolean);
});

check.addEventListener('submit', event => {
  event.preventDefault();
  if (solved[current]) return;
  const value = answer.value.trim();
  const task = tasks[current].dataset;
  if (matches(value, task.answer)) {
    solved[current] = value;
    save();
    markCorrect();
    progress();
    next.focus({preventScroll: true});
    return;
  }
  answer.setAttribute('aria-invalid', 'true');
  if (!value) feedback.textContent = 'Trag zuerst deine Antwort ein.';
  else if (!fraction(value)) feedback.textContent = 'Gib eine Zahl oder einen Bruch ein. Der Nenner darf nicht 0 sein.';
  else if (matches(value, task.trap)) feedback.textContent = task.note;
  else feedback.textContent = 'Das stimmt noch nicht. Versuch es noch einmal oder öffne den Tipp.';
  answer.focus({preventScroll: true});
  answer.select();
});

$('#previous').addEventListener('click', () => show(current - 1));
next.addEventListener('click', () => show(nextIndex()));
$('#reset').addEventListener('click', () => {
  if (!confirm('Alle Antworten dieser Übungsrunde auf diesem Gerät löschen und von vorn anfangen?')) return;
  drafts.length = 0;
  solved.fill('');
  save();
  show(0);
});
$('#print').addEventListener('click', () => window.print());

function linkedTask() {
  const number = Number(/^#aufgabe-(\d+)$/.exec(location.hash)?.[1]);
  return number >= 1 && number <= tasks.length ? number - 1 : null;
}

let current = linkedTask() ?? Math.max(0, solved.findIndex(value => !value));
show(current, true);
$('#desk').hidden = false;
$('#print').hidden = false;
$('#sheet').classList.add('print-only');
if (solved.some(Boolean)) $('#save-note').textContent = 'Auf diesem Gerät gespeichert';
window.addEventListener('hashchange', () => {
  const index = linkedTask();
  if (index !== null) show(index);
});
