import type { LineItem, Locale, Notice, PensionResult, RegimeResult } from '../../src/index.ts';
import type { Ley73ReadingCode, Ley73Result, Ley97Result } from '../../src/types.ts';
import { t, type UiKey } from './i18n.ts';
import type { FormState } from './state.ts';

type Child = Node | string | null | false | undefined;

/** Minimal DOM builder. Text always goes through text nodes (no innerHTML). */
function h(tag: string, attrs: Record<string, string> = {}, ...children: Child[]): HTMLElement {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  for (const c of children) {
    if (c === null || c === false || c === undefined) continue;
    el.append(typeof c === 'string' ? document.createTextNode(c) : c);
  }
  return el;
}

const int = (n: number): string => n.toLocaleString('en-US');

function itemRow(item: LineItem, locale: Locale): HTMLElement {
  const classes = ['item', `kind-${item.kind}`];
  if (item.estimate) classes.push('estimate');
  return h(
    'tr',
    { class: classes.join(' ') },
    h(
      'td',
      { class: 'concept', 'data-label': t(locale, 'table.concept') },
      h(
        'span',
        { class: 'item-label' },
        item.label,
        item.estimate && h('span', { class: 'badge' }, t(locale, 'table.estimate')),
      ),
      h('code', { class: 'formula' }, item.formula),
    ),
    h(
      'td',
      { class: 'basis', 'data-label': t(locale, 'table.basis') },
      h('ul', { class: 'cites' }, ...item.legalBasis.map((b) => h('li', {}, b))),
      item.criteria.length > 0 && h('ul', { class: 'criteria' }, ...item.criteria.map((c) => h('li', {}, c))),
    ),
    h('td', { class: 'num amount', 'data-label': t(locale, 'table.amount') }, item.amount.formatted),
  );
}

function table(items: readonly LineItem[], title: UiKey, locale: Locale): HTMLElement | null {
  if (items.length === 0) return null;
  return h(
    'div',
    { class: 'table-wrap' },
    h(
      'table',
      { class: 'breakdown' },
      h('caption', { class: 'table-caption' }, t(locale, title)),
      h(
        'thead',
        {},
        h(
          'tr',
          {},
          h('th', { scope: 'col' }, t(locale, 'table.concept')),
          h('th', { scope: 'col' }, t(locale, 'table.basis')),
          h('th', { scope: 'col', class: 'num' }, t(locale, 'table.amount')),
        ),
      ),
      h('tbody', {}, ...items.map((i) => itemRow(i, locale))),
    ),
  );
}

function noticeList(notices: readonly Notice[], titleKey: UiKey, id: string, locale: Locale): HTMLElement | null {
  if (notices.length === 0) return null;
  return h(
    'section',
    { class: 'notices', 'aria-labelledby': id },
    h('h4', { id }, t(locale, titleKey)),
    h('ul', {}, ...notices.map((n) => h('li', { class: n.level }, n.message))),
  );
}

/** Names only what changes against the main result: the cap, the age or both. */
function readingName(a: Ley73Result['alternatives'][number], r: Ley73Result, locale: Locale): string {
  const cap = t(locale, a.capTimes === 25 ? 'reading.cap25' : 'reading.cap10');
  const age = t(locale, a.ageRounding === 'six-month-rule' ? 'reading.six' : 'reading.completed');
  // The library lists the cap first, then the age, then both.
  if (r.alternatives.length === 3) return [cap, age, `${cap}, ${age}`][r.alternatives.indexOf(a)] ?? '';
  return r.notices.some((n) => n.code === 'reading-cap') ? cap : age;
}

const OTHER_READING: Record<Ley73ReadingCode, UiKey> = {
  'unit-uma': 'reading.unitUma',
  'group-minimum-wage': 'reading.groupMw',
  'unit-minimum-wage': 'reading.unitMw',
  'minimum-with-11': 'reading.with11',
  'minimum-without-11': 'reading.without11',
  'limit-after-age': 'reading.limitAfter',
};

/** Warnings go next to the amounts, before the breakdown, each with the regime it belongs to. */
function warningList(r: PensionResult, locale: Locale): HTMLElement | null {
  const of = (notices: readonly Notice[] | undefined, regime?: UiKey): Notice[] =>
    (notices ?? [])
      .filter((n) => n.level === 'warning')
      .map((n) => (regime ? { ...n, message: `${t(locale, regime)}. ${n.message}` } : n));
  return noticeList(
    [...of(r.notices), ...of(r.ley73?.notices, 'result.ley73'), ...of(r.ley97?.notices, 'result.ley97')],
    'notices.warnings',
    'notes-warnings',
    locale,
  );
}

function headline(r: RegimeResult, locale: Locale): HTMLElement {
  const key = r.regime === 'ley73' ? 'result.ley73' : 'result.ley97';
  const kind = r.kind ? ` · ${t(locale, r.kind === 'vejez' ? 'result.vejez' : 'result.cesantia')}` : '';
  const lump = r.regime === 'ley97' ? (r as Ley97Result).lumpSum : null;
  let main: HTMLElement;
  let sub: Child = null;
  if (r.monthlyPension) {
    main = h('p', { class: 'total', id: `total-${r.regime}` }, r.monthlyPension.formatted, h('span', { class: 'per' }, ` ${t(locale, 'result.perMonth')}`));
    if (r.regime === 'ley73') {
      const ag = r.items.find((i) => i.id === 'aguinaldo');
      if (ag) sub = h('p', { class: 'card-sub' }, `${t(locale, 'result.aguinaldo')} ${ag.amount.formatted}`);
    } else {
      sub = h('p', { class: 'card-sub' }, `${t(locale, 'result.balanceAt')}: ${(r as Ley97Result).balance.projected.formatted}`);
    }
  } else if (lump) {
    main = h('p', { class: 'total muted-total', id: `total-${r.regime}` }, lump.formatted);
    sub = h('p', { class: 'card-sub' }, t(locale, 'result.lumpSum'));
  } else {
    main = h('p', { class: 'total muted-total', id: `total-${r.regime}` }, t(locale, 'result.noPension'));
  }
  const fpb = r.regime === 'ley97' ? (r as Ley97Result).bienestarComplement : null;
  const r73 = r.regime === 'ley73' ? (r as Ley73Result) : null;
  const readings = r73
    ? [
        ...r73.otherReadings.map((o) => ({ amount: o.monthlyPension.formatted, name: t(locale, OTHER_READING[o.code]) })),
        ...r73.alternatives.map((a) => ({ amount: a.monthlyPension.formatted, name: readingName(a, r73, locale) })),
      ]
    : [];
  return h(
    'div',
    { class: `card card-${r.regime}` },
    h('p', { class: 'eyebrow' }, `${t(locale, key)}${kind}`),
    main,
    sub,
    fpb && h('p', { class: 'card-sub' }, `${t(locale, 'result.fpb')} ${fpb.upTo.formatted} ${t(locale, 'result.fpbTail')}`),
    ...readings.map((o) => h('p', { class: 'card-sub' }, `${t(locale, 'result.reading')}: ${o.amount} (${o.name})`)),
  );
}

function requirementsLine(r: RegimeResult, locale: Locale): HTMLElement {
  const q = r.requirements;
  const ok = (b: boolean): string => t(locale, b ? 'result.met' : 'result.notMet');
  return h(
    'p',
    { class: `requirements ${q.met ? 'ok' : 'ko'}` },
    h('strong', {}, `${t(locale, 'result.requirements')}: `),
    `${int(q.weeksAtRetirement)} / ${int(q.weeksRequired)} ${t(locale, 'result.weeksWord')} (${ok(q.weeksAtRetirement >= q.weeksRequired)}) · `,
    `${String(q.ageAtRetirement)} / ${String(q.ageRequired)} ${t(locale, 'result.yearsWord')} (${ok(q.ageAtRetirement >= q.ageRequired)})`,
    r.kind === 'cesantia' && ` · ${t(locale, r.regime === 'ley73' ? 'result.unemployed73' : 'result.unemployed97')}`,
  );
}

function projectionTable(r: Ley97Result, locale: Locale): HTMLElement | null {
  if (r.projection.length === 0) return null;
  return h(
    'details',
    { class: 'projection' },
    h('summary', {}, t(locale, 'result.projection')),
    // On phones the five columns do not fit: the table scrolls inside its own
    // box (reachable with the keyboard) instead of widening the page.
    h(
      'div',
      { class: 'table-wrap table-scroll', role: 'region', 'aria-label': t(locale, 'result.projection'), tabindex: '0' },
      h(
        'table',
        { class: 'proj-table' },
        h(
          'thead',
          {},
          h(
            'tr',
            {},
            h('th', { scope: 'col' }, t(locale, 'proj.year')),
            h('th', { scope: 'col', class: 'num' }, t(locale, 'proj.salary')),
            h('th', { scope: 'col', class: 'num' }, t(locale, 'proj.cv')),
            h('th', { scope: 'col', class: 'num' }, t(locale, 'proj.contrib')),
            h('th', { scope: 'col', class: 'num' }, t(locale, 'proj.balance')),
          ),
        ),
        h(
          'tbody',
          {},
          ...r.projection.map((p) =>
            h(
              'tr',
              {},
              h('td', {}, p.fraction === '1' ? p.from : `${p.from} (${p.fraction})`),
              h('td', { class: 'num' }, p.dailySalary.formatted),
              h('td', { class: 'num' }, `${p.employerCvPercent}%`),
              h('td', { class: 'num' }, p.contributions.formatted),
              h('td', { class: 'num' }, p.balanceEnd.formatted),
            ),
          ),
        ),
      ),
    ),
  );
}

function regimeSection(r: RegimeResult, locale: Locale): HTMLElement {
  const by = (s: LineItem['section']): LineItem[] => r.items.filter((i) => i.section === s);
  return h(
    'section',
    { class: `regime regime-${r.regime}`, 'aria-labelledby': `title-${r.regime}` },
    h('h3', { id: `title-${r.regime}` }, t(locale, r.regime === 'ley73' ? 'result.ley73' : 'result.ley97')),
    requirementsLine(r, locale),
    table(by('balance'), 'result.balanceTitle', locale),
    r.regime === 'ley97' && projectionTable(r as Ley97Result, locale),
    table(by('monthly'), 'result.monthlyTitle', locale),
    table(by('reference'), 'result.referenceTitle', locale),
    noticeList(r.notices.filter((n) => n.level === 'info'), 'notices.title', `notes-${r.regime}`, locale),
  );
}

function printSummary(r: PensionResult, s: FormState, locale: Locale, url: string): HTMLElement {
  return h(
    'div',
    { class: 'print-only print-summary' },
    h('p', { class: 'print-title' }, `pension-imss · ${t(locale, 'print.inputs')}`),
    h(
      'p',
      {},
      `${r.asOf} · ${s.age} → ${s.retire} ${t(locale, 'result.yearsWord')} · ${s.weeks || '0'} ${t(locale, 'result.weeksWord')}`,
    ),
    h('p', { class: 'print-url' }, url),
  );
}

/** What the marks mean and where to report an error. */
const ISSUES_URL = 'https://github.com/BEG-lag/pension-imss/issues/new';

function reviewLine(locale: Locale): HTMLElement {
  return h(
    'p',
    { class: 'review-line' },
    t(locale, 'review.body'),
    h('a', { href: ISSUES_URL, target: '_blank', rel: 'noopener noreferrer' }, t(locale, 'review.link')),
    t(locale, 'review.tail'),
  );
}

export function renderResult(r: PensionResult, s: FormState, locale: Locale, url: string): DocumentFragment {
  const frag = document.createDocumentFragment();
  const regimes = [r.ley73, r.ley97].filter((x): x is NonNullable<typeof x> => x !== null);
  const general = r.notices.filter((n) => n.level === 'info' && !n.code.startsWith('compare'));
  const weeks = r.ley73?.modalidad40 ? r.ley73.requirements.weeksAtRetirement : r.weeksAtRetirement;
  const stale = (outdated: boolean): Child => outdated && h('span', { class: 'muted' }, ` (${t(locale, 'result.outdated')})`);
  const compare = r.notices.find((n) => n.code.startsWith('compare'));
  const parts: Child[] = [
    printSummary(r, s, locale, url),
    regimes.length > 0 && h('div', { class: `cards cards-${String(regimes.length)}` }, ...regimes.map((x) => headline(x, locale))),
    compare && h('p', { class: 'compare' }, compare.message),
    warningList(r, locale),
    h(
      'dl',
      { class: 'facts' },
      h(
        'div',
        {},
        h('dt', {}, t(locale, 'result.retireOn')),
        h('dd', {}, r.retirementDate, h('span', { class: 'muted' }, ` (${r.yearsToRetirement.replace(/\.?0+$/, '')} ${t(locale, 'result.inYears')})`)),
      ),
      h('div', {}, h('dt', {}, t(locale, 'result.weeksAt')), h('dd', {}, int(weeks))),
      h('div', {}, h('dt', {}, t(locale, 'result.uma')), h('dd', {}, r.indicators.uma.daily.formatted, stale(r.indicators.uma.outdated))),
      h('div', {}, h('dt', {}, t(locale, 'result.mw')), h('dd', {}, r.indicators.minimumWage.daily.formatted)),
    ),
    ...regimes.map((x) => regimeSection(x, locale)),
    noticeList(general, 'notices.general', 'notes-general', locale),
    h(
      'div',
      { class: 'actions' },
      h('button', { type: 'button', class: 'btn primary', 'data-action': 'copy' }, t(locale, 'actions.copy')),
      h('button', { type: 'button', class: 'btn', 'data-action': 'print' }, t(locale, 'actions.print')),
    ),
    h('aside', { class: 'disclaimer' }, h('strong', {}, `${t(locale, 'disclaimer.title')}. `), t(locale, 'disclaimer.body'), reviewLine(locale)),
  ];
  for (const part of parts) if (part) frag.append(part);
  return frag;
}
