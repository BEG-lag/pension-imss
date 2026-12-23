import type { LineItem, Locale, Notice, PensionResult, RegimeResult } from '../../src/index.ts';
import type { Ley97Result } from '../../src/types.ts';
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
  return h(
    'div',
    { class: `card card-${r.regime}` },
    h('p', { class: 'eyebrow' }, `${t(locale, key)}${kind}`),
    main,
    sub,
    fpb && h('p', { class: 'card-sub' }, `${t(locale, 'result.fpb')} ${fpb.upTo.formatted} ${t(locale, 'result.fpbTail')}`),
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
    noticeList(r.notices, 'notices.title', `notes-${r.regime}`, locale),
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

export function renderResult(r: PensionResult, s: FormState, locale: Locale, url: string): DocumentFragment {
  const frag = document.createDocumentFragment();
  const regimes = [r.ley73, r.ley97].filter((x): x is NonNullable<typeof x> => x !== null);
  const general = r.notices.filter((n) => !n.code.startsWith('compare'));
  const compare = r.notices.find((n) => n.code.startsWith('compare'));
  const parts: Child[] = [
    printSummary(r, s, locale, url),
    regimes.length > 0 && h('div', { class: `cards cards-${String(regimes.length)}` }, ...regimes.map((x) => headline(x, locale))),
    compare && h('p', { class: 'compare' }, compare.message),
    h(
      'dl',
      { class: 'facts' },
      h(
        'div',
        {},
        h('dt', {}, t(locale, 'result.retireOn')),
        h('dd', {}, r.retirementDate, h('span', { class: 'muted' }, ` (${r.yearsToRetirement.replace(/\.?0+$/, '')} ${t(locale, 'result.inYears')})`)),
      ),
      h('div', {}, h('dt', {}, t(locale, 'result.weeksAt')), h('dd', {}, int(r.weeksAtRetirement))),
      h('div', {}, h('dt', {}, t(locale, 'result.uma')), h('dd', {}, r.indicators.uma.daily.formatted)),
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
    h('aside', { class: 'disclaimer' }, h('strong', {}, `${t(locale, 'disclaimer.title')}. `), t(locale, 'disclaimer.body')),
  ];
  for (const part of parts) if (part) frag.append(part);
  return frag;
}
