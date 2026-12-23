import '@fontsource/jetbrains-mono/latin-400.css';
import '@fontsource/jetbrains-mono/latin-500.css';
import '@fontsource/jetbrains-mono/latin-700.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/cormorant-garamond/latin-500-italic.css';
import './styles.css';

import {
  INDICATORS_VERIFIED_ON,
  LAW_SOURCES,
  PensionInputError,
  calculatePension,
  type Locale,
  type PensionResult,
} from '../../src/index.ts';
import { isUiKey, t, type UiKey } from './i18n.ts';
import { renderResult } from './render.ts';
import {
  LAST_BUNDLED_DATE,
  TEXT_FIELDS,
  cleanState,
  decodeLocale,
  decodeState,
  defaultAsOf,
  emptyState,
  encodeState,
  exampleState,
  isExample,
  linkProblems,
  linkState,
  pageUrl,
  regimesOf,
  toInput,
  type FormState,
  type TextKey,
} from './state.ts';

function $<T extends HTMLElement>(sel: string, type: new () => T): T {
  const el = document.querySelector(sel);
  if (!(el instanceof type)) throw new Error(`missing element ${sel}`);
  return el;
}

const form = $('#form', HTMLFormElement);
const resultBody = $('#result-body', HTMLDivElement);
const exampleNote = $('#example-note', HTMLParagraphElement);
const live = $('#live', HTMLParagraphElement);

// Screen readers hear only the new totals, once typing pauses, not the whole table.
let announceTimer: ReturnType<typeof setTimeout> | undefined;
function announce(text: string): void {
  clearTimeout(announceTimer);
  announceTimer = setTimeout(() => {
    if (live.textContent !== text) live.textContent = text;
  }, 700);
}

const today = defaultAsOf();
// Filled in by load(), from the address.
let locale: Locale = 'es';
let state: FormState = exampleState(today);
let showingExample = true;
let badLink: string[] = [];

// ------------------------------------------------------------------ i18n

function applyI18n(): void {
  document.documentElement.lang = locale === 'en' ? 'en' : 'es-MX';
  document.title = t(locale, 'meta.title');
  document.querySelector('meta[name="description"]')?.setAttribute('content', t(locale, 'meta.description'));
  for (const el of document.querySelectorAll<HTMLElement>('[data-i18n]')) {
    const key = el.dataset['i18n'] ?? '';
    if (isUiKey(key)) el.textContent = t(locale, key);
  }
  for (const el of document.querySelectorAll<HTMLElement>('[data-i18n-attr]')) {
    const [attr, key] = (el.dataset['i18nAttr'] ?? '').split(':');
    if (attr && key && isUiKey(key)) el.setAttribute(attr, t(locale, key));
  }
  $('#last-date', HTMLSpanElement).textContent = LAST_BUNDLED_DATE;
  $('#verified', HTMLSpanElement).textContent = INDICATORS_VERIFIED_ON;
  const list = $('#sources', HTMLUListElement);
  list.replaceChildren(
    ...LAW_SOURCES.filter((s) => ['lss97', 'reform2020', 'lss73', 'reform1990', 'ad1-2023'].includes(s.id)).map((s) => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = s.url;
      a.rel = 'noopener';
      a.textContent = `${s.title.split(' (')[0] ?? s.title}, ${s.date}`;
      li.append(a);
      return li;
    }),
  );
}

// ------------------------------------------------------------------ form <-> state

const input = (name: string): HTMLInputElement => $(`#${name}`, HTMLInputElement);
const select = (name: string): HTMLSelectElement => $(`#${name}`, HTMLSelectElement);

function writeForm(s: FormState): void {
  for (const name of TEXT_FIELDS) input(name).value = s[name];
  input('asOf').value = s.asOf;
  input('baja').value = s.baja;
  input('before97').checked = s.before97;
  input('spouse').checked = s.spouse;
  input('employerHousing').checked = s.employerHousing;
  input('eleven').checked = s.eleven;
  select('m40Enrollment').value = s.m40Enrollment;
  select('unit').value = s.unit;
  select('cap').value = s.cap;
  select('ageRounding').value = s.ageRounding;
  for (const r of form.querySelectorAll<HTMLInputElement>('input[name="zone"]')) r.checked = r.value === s.zone;
}

function readForm(): FormState {
  const text = Object.fromEntries(TEXT_FIELDS.map((n) => [n, input(n).value.trim()])) as Record<
    (typeof TEXT_FIELDS)[number],
    string
  >;
  const zone = form.querySelector<HTMLInputElement>('input[name="zone"]:checked')?.value;
  return {
    ...text,
    asOf: input('asOf').value || today,
    baja: input('baja').value,
    before97: input('before97').checked,
    spouse: input('spouse').checked,
    employerHousing: input('employerHousing').checked,
    eleven: input('eleven').checked,
    zone: zone === 'zlfn' ? 'zlfn' : 'general',
    m40Enrollment: select('m40Enrollment').value === 'before-2026-10-22' ? 'before-2026-10-22' : 'new',
    unit: (['group-minimum-wage', 'minimum-wage'] as const).find((u) => u === select('unit').value) ?? 'uma',
    cap: select('cap').value === '25' ? '25' : '10',
    ageRounding: select('ageRounding').value === 'six-month-rule' ? 'six-month-rule' : 'completed-years',
  };
}

// ------------------------------------------------------------------ compute

/** Where each library field error is shown and which input it marks. */
const ERRORS: { prefix: string; box: string; key: UiKey; inputs: string[] }[] = [
  { prefix: 'asOf', box: 'error-general', key: 'error.asOf', inputs: ['asOf'] },
  { prefix: 'currentAge', box: 'error-you', key: 'error.age', inputs: ['age', 'ageMonths'] },
  { prefix: 'retirementAge', box: 'error-you', key: 'error.retire', inputs: ['retire', 'retireMonths'] },
  { prefix: 'weeks', box: 'error-weeks', key: 'error.weeks', inputs: ['weeks', 'perYear'] },
  { prefix: 'ley73.modalidad40.weeks', box: 'error-m40', key: 'error.m40Weeks', inputs: ['m40Weeks'] },
  { prefix: 'ley73.modalidad40.lastDailySalary', box: 'error-m40', key: 'error.m40Last', inputs: ['m40Last'] },
  { prefix: 'ley73.modalidad40', box: 'error-m40', key: 'error.m40', inputs: ['m40Salary'] },
  { prefix: 'ley73.lastContributionDate', box: 'error-m40', key: 'error.baja', inputs: ['baja'] },
  { prefix: 'ley73.averageDailySalary', box: 'error-ley73', key: 'error.avg73', inputs: ['avg73'] },
  { prefix: 'ley97.lifetimeAverageDailySalary', box: 'error-ley97', key: 'error.lifetime', inputs: ['lifetime'] },
  { prefix: 'ley97.assumptions.cuotaSocialFactor', box: 'error-ley97', key: 'error.factor', inputs: ['csFactor'] },
  { prefix: 'ley97.assumptions.realReturnPercent', box: 'error-ley97', key: 'error.rates', inputs: ['realReturn'] },
  { prefix: 'ley97.assumptions.salaryGrowthPercent', box: 'error-ley97', key: 'error.rates', inputs: ['growth'] },
  { prefix: 'ley97.assumptions.payoutRatePercent', box: 'error-ley97', key: 'error.rates', inputs: ['payoutRate'] },
  { prefix: 'ley97.assumptions.payoutYears', box: 'error-ley97', key: 'error.rates', inputs: ['payoutYears'] },
  { prefix: 'indicators.guaranteedPensionFactor', box: 'error-general', key: 'error.factor', inputs: ['pgFactor'] },
  { prefix: 'indicators', box: 'error-general', key: 'error.indicators', inputs: ['uma', 'mw'] },
];
const BOXES = ['error-you', 'error-weeks', 'error-ley73', 'error-m40', 'error-ley97', 'error-general'];

/** Error box of each text field; the rest use their section's box in ERRORS. */
const FIELD_BOX: Partial<Record<TextKey, string>> = {
  age: 'error-you',
  ageMonths: 'error-you',
  retire: 'error-you',
  retireMonths: 'error-you',
  weeks: 'error-weeks',
  perYear: 'error-weeks',
  avg73: 'error-ley73',
  children: 'error-ley73',
  parents: 'error-ley73',
  care: 'error-ley73',
  m40Weeks: 'error-m40',
  m40Salary: 'error-m40',
  m40Last: 'error-m40',
  uma: 'error-general',
  mw: 'error-general',
  pgFactor: 'error-general',
};

/** Opens the collapsed section that holds a field, so its error can be seen. */
function reveal(name: string): void {
  const box = input(name).closest('details');
  if (box) box.open = true;
}

/** Fields that could not be read: one message per section, no result. */
function showUnreadable(fields: readonly TextKey[]): void {
  const messages = new Map<string, string[]>();
  for (const f of fields) {
    const label = input(f).closest('label')?.querySelector('span')?.textContent ?? f;
    const box = FIELD_BOX[f] ?? 'error-ley97';
    const value = input(f).value.trim();
    messages.set(box, [...(messages.get(box) ?? []), value === '' ? `${label}: ${t(locale, 'error.missing')}` : `${label}: "${value}"`]);
    reveal(f);
  }
  for (const [box, list] of messages) showError(box, `${t(locale, 'error.number')} ${list.join('; ')}.`);
  markInvalid([...fields]);
}

function showError(id: string, message: string | null): void {
  const el = $(`#${id}`, HTMLParagraphElement);
  el.hidden = message === null;
  el.textContent = message ?? '';
}

function markInvalid(names: string[]): void {
  for (const el of form.querySelectorAll('[aria-invalid]')) el.removeAttribute('aria-invalid');
  for (const n of names) input(n).setAttribute('aria-invalid', 'true');
}

function empty(key: UiKey): void {
  const p = document.createElement('p');
  p.className = 'empty';
  p.textContent = t(locale, key);
  resultBody.replaceChildren(p);
}

function update(): void {
  $('#ley73-fields', HTMLFieldSetElement).hidden = !state.before97;
  exampleNote.hidden = !showingExample;
  const { clean, errors } = cleanState(state);
  const unreadable = state.before97 ? errors : errors.filter((f) => !input(f).closest('#ley73-fields'));
  for (const id of BOXES) showError(id, null);
  markInvalid([]);

  if (badLink.length > 0) {
    showError('error-general', `${t(locale, 'error.link')} ${badLink.join(', ')}.`);
    resultBody.replaceChildren();
    return;
  }
  // The address always follows the form, behind "#", which the browser does not
  // send. What could not be read goes as typed: a reload shows it with its error.
  history.replaceState(null, '', pageUrl(location.pathname, encodeState(errors.length > 0 ? state : clean, locale)));
  if (unreadable.length > 0) {
    showUnreadable(unreadable);
    resultBody.replaceChildren();
    return;
  }

  const regimes = regimesOf(clean);
  if (!clean.age || !clean.retire || !clean.weeks || (!regimes.ley73 && !regimes.ley97)) {
    empty('result.empty');
    return;
  }

  let result: PensionResult;
  try {
    result = calculatePension(toInput(clean), { locale });
  } catch (e) {
    if (!(e instanceof PensionInputError)) throw e;
    const rule = ERRORS.find((r) => e.field.startsWith(r.prefix));
    showError(rule?.box ?? 'error-general', rule ? t(locale, rule.key) : `${t(locale, 'error.generic')} (${e.field})`);
    if (rule) markInvalid(rule.inputs);
    for (const name of rule?.inputs ?? []) reveal(name);
    resultBody.replaceChildren();
    return;
  }
  resultBody.replaceChildren(renderResult(result, clean, locale, location.href));
  const totals = [result.ley73, result.ley97]
    .filter((r) => r?.monthlyPension)
    .map((r) => `${r?.regime === 'ley73' ? 'Ley 73' : 'Ley 97'}: ${r?.monthlyPension?.formatted ?? ''}`);
  announce(totals.join(' · '));
}

// ------------------------------------------------------------------ events

form.addEventListener('input', () => {
  state = readForm();
  showingExample = false;
  badLink = [];
  update();
});
form.addEventListener('submit', (e) => {
  e.preventDefault();
});

$('#reset', HTMLButtonElement).addEventListener('click', () => {
  state = emptyState(today);
  badLink = [];
  showingExample = false;
  writeForm(state);
  update();
  input('age').focus();
});

$('#lang', HTMLButtonElement).addEventListener('click', () => {
  locale = locale === 'es' ? 'en' : 'es';
  applyI18n();
  update();
});

// "#" holds the data, so the skip link moves the focus without touching the address.
$('a.skip', HTMLAnchorElement).addEventListener('click', (e) => {
  e.preventDefault();
  const result = $('#result', HTMLElement);
  result.focus();
  result.scrollIntoView();
});

resultBody.addEventListener('click', (e) => {
  const target = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-action]');
  if (!target) return;
  if (target.dataset['action'] === 'print') window.print();
  if (target.dataset['action'] === 'copy') {
    const done = (): void => {
      target.textContent = t(locale, 'actions.copied');
      setTimeout(() => (target.textContent = t(locale, 'actions.copy')), 2000);
    };
    navigator.clipboard.writeText(location.href).then(done, () => {
      window.prompt(t(locale, 'actions.copy'), location.href);
    });
  }
});

// Print the projection too: open collapsed sections while printing.
let openedForPrint: HTMLDetailsElement[] = [];
window.addEventListener('beforeprint', () => {
  openedForPrint = [...resultBody.querySelectorAll<HTMLDetailsElement>('details:not([open])')];
  for (const d of openedForPrint) d.open = true;
});
window.addEventListener('afterprint', () => {
  for (const d of openedForPrint) d.open = false;
  openedForPrint = [];
});

// ------------------------------------------------------------------ boot

function load(): void {
  const link = linkState(location.hash, location.search);
  const fromLink = decodeState(link, today);
  locale = decodeLocale(link);
  state = fromLink ?? exampleState(today);
  showingExample = isExample(state);
  badLink = fromLink === null ? [] : linkProblems(link);
  // A link with errors is kept as it came, but out of the part that is sent.
  if (badLink.length > 0) history.replaceState(null, '', pageUrl(location.pathname, link));
  writeForm(state);
  applyI18n();
  update();
}

load();
// Opening another link in the same tab only changes what follows "#".
window.addEventListener('hashchange', () => {
  if (location.hash.includes('=')) load();
  else update();
});

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => undefined);
  });
}
