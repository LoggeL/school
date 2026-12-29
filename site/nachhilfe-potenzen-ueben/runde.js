'use strict';

const $ = selector => document.querySelector(selector);
const answer = $('#answer');
const check = $('#check');
const feedback = $('#feedback');
const next = $('#next');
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

// The first release used positions for both saved answers and #aufgabe-N links.
// Keep those positions tied to the original problems, even after regrouping.
const legacyIds = [
  'basis-1', 'basis-2', 'basis-3', 'basis-4', 'basis-5', 'basis-6',
  'extra-1', 'extra-2', 'extra-3', 'extra-4', 'extra-5', 'extra-6',
  'extra-7', 'extra-8', 'extra-9', 'extra-10', 'extra-11', 'extra-12'
];

function restore(storageKey, tasks) {
  try {
    let saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved === null) {
      const legacy = JSON.parse(localStorage.getItem('school.potenzen.2.3.v1'));
      saved = Object.fromEntries(legacyIds.map((id, i) => [id, legacy?.[i]]));
    }
    return tasks.map(task => {
      const value = saved[task.id];
      return typeof value === 'string' && value.length <= answer.maxLength &&
        matches(value, task.dataset.answer) ? value : '';
    });
  } catch {
    return tasks.map(() => '');
  }
}

const rounds = [...document.querySelectorAll('#sheet .round')].map(sheet => {
  const tasks = [...sheet.querySelectorAll('article')];
  const storageKey = 'school.potenzen.2.3.' + sheet.id + '.v2';
  const solved = restore(storageKey, tasks);
  return {
    sheet, tasks, storageKey, solved, drafts: [],
    current: Math.max(0, solved.findIndex(value => !value)),
    note: solved.some(Boolean) ? 'Auf diesem Gerät gespeichert' : ''
  };
});
let round;

function save() {
  const values = round.tasks.map((task, i) => [task.id, round.solved[i]]);
  try {
    localStorage.setItem(round.storageKey, JSON.stringify(Object.fromEntries(values)));
    round.note = 'Auf diesem Gerät gespeichert';
  } catch {
    round.note = 'Nur in diesem Tab gespeichert';
  }
  $('#save-note').textContent = round.note;
}

function selectRound(selected) {
  round = selected;
  for (const option of rounds) option.sheet.hidden = option !== round;
  for (const link of document.querySelectorAll('#rounds a')) {
    if (link.hash === '#' + round.sheet.id) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  }
  $('#save-note').textContent = round.note;
  $('#progress').max = round.tasks.length;
  $('#picker').replaceChildren();
  buttons.length = 0;
  for (const group of round.sheet.querySelectorAll('section')) {
    const section = document.createElement('section');
    section.dataset.level = group.dataset.level;
    section.append(group.querySelector('h2').cloneNode(true));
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
}

function nextIndex() {
  const {current, tasks, solved} = round;
  if (current + 1 < tasks.length) return current + 1;
  const firstOpen = solved.findIndex(value => !value);
  return firstOpen >= 0 && firstOpen < current ? firstOpen : 0;
}

function progress() {
  const {current, tasks, solved, drafts} = round;
  const count = solved.filter(Boolean).length;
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
  const {tasks, solved} = round;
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
  round.current = index;
  const {tasks, solved, drafts} = round;
  const task = tasks[index];
  const group = task.parentElement;
  $('#counter').textContent = 'Aufgabe ' + (index + 1) + ' von ' + tasks.length;
  $('#level').dataset.level = group.dataset.level;
  $('#level').textContent = group.querySelector('h2').textContent;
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
    history.replaceState(null, '', '#' + task.id);
    $('#counter').focus({preventScroll: true});
    const card = $('.exercise').getBoundingClientRect();
    if (card.top < 0 || card.bottom > innerHeight) $('.exercise').scrollIntoView();
  }
}

answer.addEventListener('input', () => {
  const {drafts, solved, current} = round;
  drafts[current] = answer.value;
  feedback.textContent = '';
  answer.removeAttribute('aria-invalid');
  $('#reset').disabled = !drafts.some(Boolean) && !solved.some(Boolean);
});

check.addEventListener('submit', event => {
  event.preventDefault();
  const {solved, tasks, current} = round;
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

$('#previous').addEventListener('click', () => show(round.current - 1));
next.addEventListener('click', () => show(nextIndex()));
$('#reset').addEventListener('click', () => {
  const name = round.sheet.querySelector('.sheet-title').textContent;
  if (!confirm('Alle Antworten der Runde "' + name + '" auf diesem Gerät löschen und von vorn anfangen?')) return;
  round.drafts.length = 0;
  round.solved.fill('');
  save();
  show(0);
});
$('#print').addEventListener('click', () => window.print());

function openLink(initial = false) {
  const hash = location.hash.slice(1);
  const old = /^aufgabe-(\d+)$/.exec(hash);
  const id = old ? legacyIds[Number(old[1]) - 1] : hash;
  const target = document.getElementById(id);
  const selected = rounds.find(option => option.sheet === target || option.tasks.includes(target));
  if (!initial && !selected && hash) return;
  const active = selected ?? rounds[0];
  if (active !== round) selectRound(active);
  const index = round.tasks.indexOf(target);
  show(index < 0 ? round.current : index, initial);
}

openLink(true);
$('#desk').hidden = false;
$('#print').hidden = false;
$('#sheet').classList.add('print-only');
window.addEventListener('hashchange', () => openLink());
