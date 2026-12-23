<p align="center">
  <a href="https://pivotek.mx"><img src="assets/pivotek-logo.svg" alt="PIVOTEK" width="200"></a>
</p>

<p align="right"><strong>English</strong> · <a href="README.es.md">Español</a></p>

<p align="center">
  <img src="assets/banner.svg" alt="pension-imss: how much will my IMSS pension be? Two bars compare a Ley 73 cesantía pension of $14,436.68 a month with a Ley 97 guaranteed pension of $10,571.45, each with its article." width="100%" />
</p>

<p align="center">
  <a href="https://github.com/BEG-lag/pension-imss/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/BEG-lag/pension-imss/actions/workflows/ci.yml/badge.svg" /></a>
  <img alt="Zero runtime dependencies" src="https://img.shields.io/badge/runtime%20deps-0-cfff45?labelColor=0a0c10" />
  <img alt="TypeScript strict" src="https://img.shields.io/badge/TypeScript-strict-7fd8ff?labelColor=0a0c10" />
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-eceee6?labelColor=0a0c10" /></a>
</p>

# pension-imss

**"¿Cuánto me tocará de pensión?": a rigorous estimator of the IMSS old-age (_vejez_) and _cesantía en edad avanzada_ pension under both regimes of Mexico's Ley del Seguro Social: the 1973 law ("Ley 73") and the current law ("Ley 97", with the 2020 reform).**
A dependency-free TypeScript library plus a static web app. Every step carries its formula and the article that supports it, and the main points the courts or the IMSS read differently are explicit options.

- **Exact arithmetic, estimated result.** No floating point: quantities are exact fractions on `BigInt`, rounded once per line item under documented rules. The official amount may differ: the IMSS sets it from your certified record.
- **Cites its sources.** Each line carries its statutory basis (LSS 1973, LSS 1997, the 2001, 2004 and 2020 decrees) and the SCJN criteria it relies on. UMA, minimum wage and INPC values carry their official source.
- **Honest about the gray areas.** UMA or minimum wage, a cap of 10 or 25 times, the six-month age rule and the 11% on the minimum pension are options, each with its citation. When another reading changes your Ley 73 pension, its amount is shown next to the result.
- **Warns before you use the number.** Expired official values, Modalidad 40 under the October 2026 rules, rights about to lapse and ambiguous input are flagged next to the result.
- **Projections are labeled as such.** The AFORE projection uses editable assumptions (real return, salary growth, payout horizon), never a forecast, and never recommends an AFORE.
- **Private by design.** The web app runs entirely in the browser, works offline and sends your data to no server. It stays in the page address after `#`, a part the browser does not send; whoever gets your link does see it.

**Try it:** https://beg-lag.github.io/pension-imss/ (the Spanish interface has an English toggle).

<p align="center">
  <img src="assets/screenshot-desktop.png" alt="The web estimator: the form on the left (ages, weeks, salaries, family, AFORE) and on the right a Ley 73 pension of $14,436.68 and a Ley 97 pension of $10,571.45 a month, with the Ley 73 breakdown and its legal basis." width="100%" />
</p>

<details>
<summary>More screenshots: phone, and an English Ley 97 case with the year-by-year projection</summary>

<p align="center">
  <img src="assets/screenshot-mobile-form.png" alt="Phone layout of the form." width="32%" />
  <img src="assets/screenshot-mobile-result.png" alt="Phone layout of the result cards." width="32%" />
</p>
<p align="center">
  <img src="assets/screenshot-result-en.png" alt="English result for Ley 97: AFORE balance, year-by-year projection, programmed withdrawal topped up to the guaranteed pension, and calculation notes." width="60%" />
</p>
</details>

## Contents

- [Quickstart](#quickstart)
- [Worked example](#worked-example)
- [How it works](#how-it-works)
- [Rules and legal basis](#rules-and-legal-basis)
- [Debatable points, exposed as options](#debatable-points-exposed-as-options)
- [Rounding](#rounding)
- [Official data](#official-data)
- [Limitations](#limitations)
- [Development](#development)
- [Disclaimer](#disclaimer)
- [Author](#author)

## Quickstart

### Library

Not published to npm yet. Install it from GitHub (it builds on install):

```bash
npm install github:BEG-lag/pension-imss
```

```ts
import { calculatePension } from 'pension-imss';

const result = calculatePension(
  {
    asOf: '2026-11-17', // official values of this date; amounts in pesos of this date
    currentAge: { years: 58 },
    retirementAge: { years: 60 }, // cesantía from 60, vejez at 65
    weeks: { current: 1350 }, // + 52 a year until retirement by default
    registeredBefore1997: true, // may choose Ley 73
    ley73: { averageDailySalary: '850', family: { spouse: true } },
    ley97: { lifetimeAverageDailySalary: '700', currentDailySalary: '900', balance: { rcv: '650000' } },
  },
  { locale: 'en' }, // labels, formulas and notes in English ('es' by default)
);

result.ley73?.monthlyPension?.formatted; // '$14,436.68'
result.ley97?.monthlyPension?.formatted; // '$10,571.45'
result.ley73?.items[0];
// {
//   id: 'basic',
//   label: 'Basic amount (cuantía básica)',
//   amount: { centavos: 336104, amount: '3361.04', formatted: '$3,361.04' },
//   formula: '$850.00 × 365 × 13.00% ÷ 12 (7.2458 UMA: group 6.01 and above)',
//   legalBasis: ['LSS 1973 art. 167', 'LSS 1973 art. 33'],
//   criteria: ['Cap of art. 33: Amparo directo 1/2023, Segunda Sala, 19-04-2023 (precedente obligatorio)', ...],
//   ...
// }
result.comparison; // { higher: 'ley73', difference: { formatted: '$3,865.23', ... } }
result.notices; // explanations and warnings, each tied to an article or a court decision
```

Everything is typed: `PensionInput`, `PensionResult`, `Ley73Result`, `Ley97Result`, `LineItem`, `Notice`. Invalid input throws a `PensionInputError` with the offending `field`.

<details>
<summary>All inputs</summary>

| Field | Meaning | Default |
|---|---|---|
| `asOf` | Estimate date, `YYYY-MM-DD`. Official values in force that day; every amount is in pesos of that day | required |
| `currentAge`, `retirementAge` | `{ years, months }` | required |
| `weeks.current`, `weeks.perYear` | Weeks recognized today (constancia de semanas cotizadas) and weeks per year until retirement | `perYear` 52 |
| `registeredBefore1997` | First IMSS registration before 1997-07-01 (Ley 73 available) | `false` |
| `ley73.averageDailySalary` | Average daily salary of the last 250 weeks | required for Ley 73 |
| `ley73.family` | `spouse`, `children` (under 16, or 25 studying), `dependentParents` | none |
| `ley73.careAssistancePercent` | Art. 166 care allowance, up to 20 | 0 |
| `ley73.modalidad40` | `{ weeks, dailySalary, enrollment, lastDailySalary }` of voluntary continuation (art. 218). The weeks are the last ones before retirement, replace ordinary weeks and must fit in the time left. `enrollment`: `new` or `before-2026-10-22`; a new one needs `lastDailySalary` | none; `new` from 2026-10-22 |
| `ley73.lastContributionDate` | Last baja, to check the conservación de derechos (art. 182) and the reentry (art. 183) | none, with a warning if `perYear` is 0 |
| `ley97.lifetimeAverageDailySalary` | Average SBC of the whole affiliation, INPC-updated (row of the guaranteed pension table) | required for Ley 97 |
| `ley97.currentDailySalary` | Current SBC, to project contributions | lifetime average |
| `ley97.lastYearDailySalary` | Average SBC of the last 52 weeks, without Modalidad 40, for the complement of the Fondo de Pensiones para el Bienestar | current SBC, with a warning |
| `ley97.employerHousing` | Adds the 5% employer housing contribution, if not used for a mortgage | `false`, with a warning |
| `ley97.balance` | `rcv`, `housing`, `voluntary` balances | 0 |
| `ley97.voluntaryMonthly`, `ley97.zone` | Monthly voluntary contributions; `general` or `zlfn` | 0, `general` |
| `ley97.assumptions` | `realReturnPercent` (3), `salaryGrowthPercent` (0), `payoutYears` (85 minus age, at least 15), `payoutRatePercent` (3), `cuotaSocialFactor` (1; from 1 to 3). The return is net of fees | as shown |
| `options.ley73` | `unit`, `groupUnit`, `capTimes`, `ageRounding`, `elevenPercentOnMinimum` (see below) | as shown below |
| `indicators` | `umaDaily`, `minimumWageDaily`, `guaranteedPensionFactor` overrides | official tables |

</details>

### Web app

```bash
npm install
npm run dev        # http://localhost:5173/pension-imss/
npm run build:web  # static site in web-dist/ (base path /pension-imss/)
```

The build is a static folder with no server and no third-party requests: fonts are self-hosted and a service worker asks the server for the page first and uses the saved copy only offline or if the server fails. The address updates as you type (`#f=2026-11-17&e=58&r=60&s=1350&sp=850&sv=700&sb=900&af=650000&a=1&c=1`), so an estimate can be shared without names, CURP or NSS, but with the age, salaries and balance typed in. Links made before 2026-12-23 carried that data after `?`, which does reach the server when they are opened: they still work, and the page converts them to `#`. Numbers take a decimal point and commas only for thousands in pesos and weeks: `850,50`, `1.350` weeks or a factor of `1,350` give an error in their field, not another figure, and a link with unreadable data calculates nothing. "Print or save PDF" produces a clean black-on-white breakdown. The form explains where each number comes from (the IMSS _constancia de semanas cotizadas_ and the AFORE statement).

## Worked example

Someone aged 58, first registered before July 1997, retiring at 60 with 1,350 weeks today (52 more a year), a Ley 73 average salary of $850 a day, a spouse, and an AFORE balance of $650,000. The block below is generated by [`scripts/readme-example.ts`](scripts/readme-example.ts) from the library itself, and a test fails if the README drifts from it.

<!-- example:start (generated by scripts/readme-example.ts, do not edit) -->
Retires on 2028-11-17 with 1,454 weeks · UMA $117.31 · minimum wage $315.04 (values of the estimate date, 2026-11-17).

**Ley 73 (cesantía at 60, spouse, default options: UMA for the cap and the salary group, cap of 10 times)**

| Item | Formula | Legal basis | Amount |
|---|---|---|---:|
| Basic amount (cuantía básica) | `$850.00 × 365 × 13.00% ÷ 12 (7.2458 UMA: group 6.01 and above)` | LSS 1973 art. 167, LSS 1973 art. 33 | $3,361.04 |
| Annual increments | `(1,454 - 500) = 954 weeks = 18 × 52 + 18 → 18.5; $850.00 × 365 × 18.5 × 2.450% ÷ 12` | LSS 1973 art. 167 | $11,718.40 |
| Pension (basic amount plus increments) | `$3,361.04 + $11,718.40` | LSS 1973 art. 167 | $15,079.44 |
| Family allowance: spouse or partner | `15% × $15,079.44` | LSS 1973 art. 164 fr. I | $2,261.92 |
| Old-age pension at 65 | `$15,079.44 + allowances and limit` | LSS 1973 art. 167, LSS 1973 art. 164, LSS 1973 art. 169 | $17,341.36 |
| Reduction for early old age (cesantía) | `-25% × $17,341.36 (60 years = 75%)` | LSS 1973 art. 171 | -$4,335.34 |
| 11% increase (2004 decree) | `11% × $13,006.02` | Decreto DOF 20-12-2001, art. Décimo Cuarto Transitorio, inc. b) (reformado DOF 05-01-2004) | $1,430.66 |
| **Monthly cesantía pension** | `sum of the rows above` | LSS 1973 art. 145, LSS 1973 art. 171 | **$14,436.68** |

**Ley 97 (AFORE projection with the default assumptions: 3% real return, 0% real salary growth, payout over 25 years at 3%)**

| Item | Formula | Legal basis | Amount |
|---|---|---|---:|
| Current AFORE balance | `RCV $650,000.00 + housing $0.00 + voluntary $0.00` | LSS 1997 art. 159 fr. I | $650,000.00 |
| _Projected contributions_ | `2 years, 52 weeks a year: SBC $900.00 × (2% + 8.469% → 9.560% + 1.125%)` | LSS 1997 art. 168, Decreto DOF 16-12-2020, transitorios Segundo y Tercero | _$79,754.80_ |
| _Projected returns_ | `3% real a year (assumption)` | LSS 1997 art. 159 fr. I | _$40,727.55_ |
| _Estimated balance at retirement_ | `$650,000.00 + $79,754.80 + $40,727.55` | LSS 1997 art. 159 fr. I | _$770,482.35_ |
| _Estimated programmed withdrawal_ | `$770,482.35 × 0.057428 ÷ 12 (25 years, 3% real)` | LSS 1997 art. 157 fr. II, LSS 1997 art. 159 fr. V, LSS 1997 art. 194 | _$3,687.26_ |
| Top-up to the guaranteed pension | `$10,571.45 (table: 5.0+ UMA, 60 years, column 11/11 → $7,829.00 × 1.350294 (INPC)) - $3,687.26` | LSS 1997 art. 170, LSS 1997 art. 172, Decreto DOF 16-12-2020, transitorio Cuarto | $6,884.19 |
| **Monthly cesantía pension** | `sum of the rows above` | LSS 1997 art. 154, LSS 1997 art. 157 | **$10,571.45** |

Not settled, the unit of the salary group: $14,436.68 a month with the art. 167 group in UMA (an interpretation of this tool [ASSUMPTION]) or $16,510.42 with the group in minimum wages, as the article reads. The SCJN Segunda Sala held that the cap of art. 33 is measured in UMA (amparo directo 1/2023), but that ruling does not mention art. 167 or the groups. Ask the IMSS or a lawyer before you decide.

With these inputs, Ley 73 pays $3,865.23 more a month than Ley 97. You choose when you retire, and the IMSS must compute both (LSS 1997, transitorio Cuarto).
<!-- example:end -->

The hand computation of this case, line by line, is in [`test/worked-examples.test.ts`](test/worked-examples.test.ts) together with six more cases (the minimum pension, the 10 or 25 times cap, the art. 169 limit, a denied Ley 97 pension, the guaranteed pension in the transition, and Modalidad 40) and the IMSS example of conservación de derechos.

## How it works

```mermaid
flowchart TD
  IN["Inputs: ages, weeks, salaries, family, AFORE balance"] --> Y{"Registered before 1997-07-01?"}
  Y -->|yes| L73["Ley 73"]
  Y -->|"no (or also)"| L97["Ley 97"]
  L73 --> AVG["Average of the last 250 weeks<br/>(+ Modalidad 40) capped at 10 x UMA<br/>(art. 33; SCJN)"]
  AVG --> G["Group in times the UMA<br/>art. 167 table: basic % + increments per 52 weeks"]
  G --> FAM["+ asignaciones familiares / ayuda asistencial (art. 164, 166)<br/>limit 100% of salary (art. 169)"]
  FAM --> CES["x cesantía % by age (art. 171)"]
  CES --> MIN["floor: 1 minimum wage (art. 168; 2001 decree a)"]
  MIN --> F11["x 1.11 (2001 decree, reformed 2004, b)"]
  L97 --> REQ["Weeks required by year<br/>750 in 2021 ... 1,000 in 2031"]
  L97 --> PROJ["AFORE projection<br/>2% + employer CyV 2023-2030 + 1.125% + cuota social<br/>(assumptions)"]
  PROJ --> RP["Retiro programado (annuity, assumptions)"]
  REQ --> PG["Pensión garantizada table (art. 170)<br/>x INPC update"]
  RP --> MAX["Pension = max(retiro programado, garantizada)<br/>or lump sum if weeks are short"]
  PG --> MAX
  F11 --> CMP["Compare both regimes"]
  MAX --> CMP
```

The core is a pure function, [`calculatePension`](src/calculate.ts), over two engines ([`src/ley73.ts`](src/ley73.ts), [`src/ley97.ts`](src/ley97.ts)), exact rational arithmetic ([`src/rational.ts`](src/rational.ts)), civil dates without time zones ([`src/dates.ts`](src/dates.ts)) and the official tables ([`src/data/`](src/data)).

## Rules and legal basis

The full rule book, in Spanish, with links, dates consulted (2026-11-17 and 2026-12-23) and a VERDE / AMARILLO / ROJO traffic light per rule, is [`docs/reglas.md`](docs/reglas.md). Summary:

| Step | Rule implemented | Legal basis |
|---|---|---|
| Who may choose Ley 73 | First registered before 1997-07-01; the IMSS must estimate both regimes on request | LSS 1997 transitorios Tercero and Cuarto |
| Ley 73 requirements | 500 weeks; cesantía at 60 and out of paid work (not checked, a notice says so), vejez at 65 | LSS 1973 arts. 138, 143, 145 |
| Average salary | Daily average of the last 250 weeks (1,750 days) | LSS 1973 art. 167 |
| Cap | 10 times the unit by default; 25 as an option. When the cap matters both amounts are shown | LSS 1973 art. 33; SCJN AD 1/2023; 2a./J. 85/2010, 2a./J. 164/2019, 2a./J. 14/2021; IMSS boletín 064/2020 |
| Unit of the cap | UMA by default; minimum wage as an option | Desindexación decree (DOF 2016-01-27); SCJN AD 1/2023 and AR 266/2022 |
| Unit of the salary group | UMA by default, an interpretation of this tool [SUPUESTO]; if it changes the pension, the amount in minimum wages is shown | LSS 1973 art. 167 (which says general minimum wage); desindexación decree |
| Cuantía básica and increments | 22-group table; one increment per 52 weeks beyond 500, half for 13 to 26 extra weeks | LSS 1973 art. 167 (DOF 1990-12-27) |
| Family allowances | Spouse 15%, each child 10%, dependent parents 10% each; ayuda asistencial 15% or 10%; up to 20% for care needs | LSS 1973 arts. 164, 166 |
| Limit | Pension with allowances up to 100% of the average salary, unless the pension alone exceeds it. Applied before the age percentage; both amounts are shown if the order matters | LSS 1973 art. 169 |
| Cesantía | 75% at 60 to 95% at 64 of the vejez pension | LSS 1973 art. 171 |
| Minimum pension | One minimum wage a month (x 365 / 12) | LSS 1973 art. 168; 2001 decree, Décimo Cuarto Transitorio a) |
| 11% increase | x 1.11 for pensioners of 60 or more, no upper limit | 2001 decree, Décimo Cuarto Transitorio b) (reformed DOF 2004-01-05); CT 78/2017 |
| Aguinaldo | One monthly payment a year | LSS 1973 art. 167, last paragraph |
| Modalidad 40 | Last weeks before retirement. New enrollment from 2026-10-22: salary between the last one registered and that plus one UMA (temporary measure); earlier: up to 25 UMA. Rate 2% + employer CyV + 1.125% + 2.375% + 1.425% | LSS 1997 arts. 218, 28, 168, 147, 25; ACDO.AS2.HCT.101026/302.P.DG (DOF 2026-10-21) |
| Conservación de derechos | A quarter of the weeks in days (IMSS rounding), at least twelve months in the law and 364 days in IMSS practice; on reentry, 26 or 52 new weeks depending on the gap. If age 60 or 65 was reached within the period, a warning says so without stating the loss or the right | LSS 1973 arts. 182, 183; IMSS procedure 9220-003-330 |
| Ley 97 requirements | 60 (cesantía) or 65 (vejez); 750 weeks in 2021 rising 25 a year to 1,000 in 2031; cesantía also requires being out of paid work. If the birthday may fall in two years with different requirements, both results are shown | LSS 1997 arts. 154, 162; 2020 decree transitorio Cuarto |
| Contributions | Retiro 2%; employer CyV by band 2023-2030; worker 1.125%; cuota social up to 4 UMA | LSS 1997 art. 168; 2020 decree transitorios Segundo, Tercero |
| Pension | Retiro programado (projection) or the guaranteed pension, whichever is higher | LSS 1997 arts. 157, 170 to 172, 194 |
| Guaranteed pension | Art. 170 table by salary row, age and weeks column, updated with the INPC | LSS 1997 art. 170; 2020 decree transitorio Cuarto |
| Fondo de Pensiones para el Bienestar | Apart from the pension and never added: up to the lower of the monthly salary of the last 52 weeks (x 30.4) and $17,885.85 (2026), minus the pension. Only vejez, age 65, first contributions since 1997-07-01 | Decree DOF 2024-04-30, transitorio Segundo c); [IMSS](https://www.imss.gob.mx/pensiones/fondo-pensiones-bienestar) |
| Pension denied | Lump-sum withdrawal; medical care with 750 weeks | LSS 1997 arts. 154, 162 |
| Housing | Unused housing savings fund the pension; the future 5% employer contribution is optional | Ley del INFONAVIT arts. 29 fr. II and 40 |

## Debatable points, exposed as options

| Point | Default | Alternative | Why it is debatable |
|---|---|---|---|
| Unit of the art. 33 cap (`unit`) | **UMA**: the SCJN Segunda Sala held in amparo directo 1/2023 (2023-04-19, binding precedent) that the 10-times cap of art. 33 is quantified in UMA, following AR 266/2022 | `minimum-wage`: the literal text of art. 33 | The 2016 de-indexation turned references to the minimum wage into UMA. |
| Unit of the art. 167 salary group (`groupUnit`; by default, that of `unit`) | **UMA** [SUPUESTO]: an interpretation of this tool. AD 1/2023 does not mention art. 167 or the groups | `minimum-wage`: the article says "Salario Mínimo General" | With minimum wages the group is lower and the basic amount higher. At 60, with 1,350 weeks, a spouse and an average of $850: $13,223.83 with the UMA, $15,541.12 with minimum wages. Both are shown. |
| Cap on the average salary (`capTimes`) | **10 times**: art. 33 LSS 1973; 2a./J. 85/2010, 2a./J. 164/2019 (10a.), 2a./J. 14/2021 (11a.) | `25`: the IMSS administrative criterion (Consejo Técnico, boletín 064/2020) | The SCJN held that the 25 do not apply to Ley 73 (AD 1/2023, paras. 173 to 176); the IMSS grants with 25 and may adjust in court. It decides whether Modalidad 40 above 10 UMA pays off. When the cap matters both amounts are shown. |
| Age for the cesantía table (`ageRounding`) | Completed years | `six-month-rule`: art. 171 in the 1973 text adds a year when the age exceeds it by six months | The current IMSS procedure speaks of completed years; whether the 1973 sentence still applies was not verified. From six months on both amounts are shown. |
| 11% on the minimum pension (`elevenPercentOnMinimum`) | Applied: 1 minimum wage x 1.11 = $10,636.54 a month in 2026, the figure the press reports; no official IMSS document confirming it was found [BRECHA DE DATO] | Not applied: $9,582.47 (literal reading of the 2004 decree: increases a and b do not add up) | The decree raises low pensions to one minimum wage (a) and multiplies the others by 1.11 (b). Both amounts are shown. |
| Order of the art. 169 limit and the art. 171 age percentage | The limit first | The percentage first (reported, not an option) | The law does not state the order. Both amounts are shown if the pension changes. |
| AFORE projection assumptions | 3% real return net of fees, 0% real salary growth, payout to age 85 at 3% real, cuota social as printed | Any value | Projections, not law. Shown as estimates, never as investment advice. |

Judicial criteria are cited by number and, when verified, by registry number (_registro digital_). Verify that they remain in force before citing them in a filing.

## Rounding

1. Salaries are rounded to centavos.
2. Weeks, percentages and "veces" stay exact fractions; the "veces" are rounded to two decimals only to pick a table row.
3. Each line item is computed exactly and rounded **once**, half away from zero, to centavos.
4. A percentage applies to the rounded subtotal shown above it (the spouse allowance is 15% of the pension as displayed), so every formula can be redone from the numbers shown.
5. Subtotals and totals are sums of rounded items, so the tables always add up (checked by a property test).

## Official data

Values checked against their official publications on 2026-11-17 (the 2027 minimum wage, on 2026-12-23). They live in [`src/data/indicators.ts`](src/data/indicators.ts) with their sources. The UMA 2027 is published in January and takes effect on February 1, 2027: until an update ships, later dates use the 2026 UMA and INPC factor with a visible warning, for one year at most. Without a published minimum wage (from 2028) the calculation stops with an error and asks for the value.

| Indicator | Value | In force | Source |
|---|---|---|---|
| UMA 2026 | $117.31 daily | 2026-02-01 to 2027-01-31 | [INEGI](https://www.inegi.org.mx/temas/uma/), [DOF 2026-01-09](https://dof.gob.mx/nota_detalle.php?codigo=5778072&fecha=09/01/2026) |
| UMA 2016 to 2025 | $73.04, $75.49, $80.60, $84.49, $86.88, $89.62, $96.22, $103.74, $108.57, $113.14 | February to January | [INEGI](https://www.inegi.org.mx/temas/uma/) |
| Minimum wage 2027, general | $348.12 daily (ZLFN $462.91) | 2027 | [CONASAMI, DOF 2026-12-21](https://sidof.segob.gob.mx/notas/5808309) |
| Minimum wage 2026, general | $315.04 daily (ZLFN $440.87) | 2026 | [CONASAMI, DOF 2025-12-09](https://dof.gob.mx/nota_detalle.php?codigo=5775534&fecha=09/12/2025) |
| Minimum wage 2016 to 2025, general | $73.04, $80.04 ($88.36 from 2017-12-01), $88.36, $102.68, $123.22, $141.70, $172.87, $207.44, $248.93, $278.80 | calendar years | CONASAMI tables, see [`docs/reglas.md`](docs/reglas.md) |
| INPC December 2019 / December 2025 | 105.934 / 143.042 | | [INEGI](https://www.inegi.org.mx/contenidos/saladeprensa/boletines/2026/inpc/inpc_2q2026_01.pdf) |
| Guaranteed pension update factor | 143.042 / 105.934 = 1.350294 | 2026-02-01 to 2027-01-31 | derived from the INPC [ESTIMADO] |
| Limit of the Fondo de Pensiones para el Bienestar | 2024: $16,777.68; 2025: $17,364.90; 2026: $17,885.85 a month. 2027: not found [BRECHA DE DATO] | calendar year | [IMSS](https://www.imss.gob.mx/pensiones/fondo-pensiones-bienestar) |
| Ley del Seguro Social | text in force, last reform DOF 2026-01-15 | | [Cámara de Diputados](https://www.diputados.gob.mx/LeyesBiblio/pdf/LSS.pdf) |

Every amount is in pesos of the estimate date. A retirement in the future is estimated in constant pesos: the minimum wage, the UMA and the guaranteed pension are held at their current real value.

## Limitations

- **Only vejez and cesantía en edad avanzada.** Invalidez, riesgos de trabajo, viudez, orfandad and ascendientes are not modeled; neither are ISSSTE portability (art. 170, third paragraph) or special regimes.
- **The 250-week average is an input.** The tool does not parse the constancia de semanas cotizadas or apply the per-period caps of each date; it caps the average.
- **Only the age is entered, not the birthday.** The dates of turning 60 or 65 have a margin of a month, or of a year if you leave the months out. A warning says so when that margin may change the conclusion.
- **Ley 73 sources:** the 1973 law is abrogated and its final compiled text is not published by the Cámara de Diputados. Arts. 164, 168, 169 and 171 follow the 1973 text and the 1990 reform; later changes, if any, were not found (see [`docs/reglas.md`](docs/reglas.md), section 22).
- **Ley 97 is a projection.** The retiro programado is an annuity with your assumptions, not the CNSF tables of art. 194; the renta vitalicia needs insurer quotes and is not priced. The employer rate of each 12-month period is weighted by the days in each calendar year; it changes on January 1.
- **Cuota social and guaranteed pension updates:** the quarterly INPC updates of the cuota social are not published; the guaranteed pension uses an INPC factor derived from official indices (bundled for February 2026 to January 2027).
- **Modalidad 40** checks the salary allowed, that the weeks fit before retirement and, with a baja date, the five-year deadline. The 52 weeks in the last five years are a note, not a check. The limit of October 2026 is temporary and the press reports amparo suspensions, unconfirmed. Its effect under Ley 97 is not projected (with a warning).
- **Fondo de Pensiones para el Bienestar:** a maximum if every IMSS requirement is met, which the tool cannot verify, and subject to the sufficiency of the Fondo. The 2027 limit was not found: the 2026 one is used with a warning.
- **Employer housing contribution (5%):** left out unless you ask for it, and projected with the return assumed for the AFORE, not the INFONAVIT one.
- **Not included:** taxes (ISR) on pensions, the retiro subaccount handed over under Ley 73 (SAR 92 and retiro 97), the art. 158 early pension, and the end of family allowances when children turn 16 or 25 (the estimate is for the retirement date).

## Development

```bash
npm install
npm run check        # typecheck + lint + em-dash check + tests with coverage + build
npm run test:watch
npm run example      # print the README worked example from the code
npm run readme:sync  # rewrite the example blocks in both READMEs
npm run build:web && npm run screenshots   # headless-browser smoke checks + screenshots
```

- **Tests** ([`test/`](test)): 201 tests in 17 files, with 100% line coverage of the library. The `fix-*.test.ts` files pin, with amounts, the faults fixed after the audit of 2026-12-23. They include seven hand-checked worked examples with the arithmetic in comments, integrity checks of every transcribed table (for example, the 65+ row of the guaranteed pension table equals the 60 row shifted two columns), edge cases (every option, both languages, dates outside the tables, invalid input), property-based tests with [fast-check](https://fast-check.dev) (tables add up, the minimum is respected, more weeks or a later retirement never lower the pension, and a pinned test showing that the 1990 art. 167 table is not monotonic at group boundaries), the README drift test and the shareable-URL state. Coverage thresholds are enforced in CI.
- **Browser checks** ([`scripts/screenshots.ts`](scripts/screenshots.ts)): no console errors, no horizontal scroll at 390 px, every control labelled, keyboard toggling of the Ley 73 checkbox and the zone radios, shared links restore the form, and a print view without the form.
- **CI** ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)): typecheck, lint, em-dash check, tests with coverage and build on Node 22 and 24. [`pages.yml`](.github/workflows/pages.yml) deploys the app to GitHub Pages.

```
src/
  calculate.ts        entry point: dates, indicators, both regimes, comparison
  ley73.ts            Ley 73 engine (arts. 167 to 171, decrees of 2001 and 2004)
  ley97.ts            Ley 97 engine (AFORE projection, guaranteed pension)
  data/               official values and statutory tables, with sources
  rational.ts         exact BigInt fractions and rounding
  messages.ts         Spanish and English labels and notes
docs/reglas.md        rule book with legal basis and traffic lights (Spanish)
web/                  static app (Vite, vanilla TypeScript)
test/                 Vitest + fast-check
scripts/              README example, screenshots, em-dash check
```

## Disclaimer

**Estimación informativa. No constituye asesoría legal, financiera ni de inversión. Confirma con el IMSS, tu AFORE o un abogado.**

(Estimate for reference only. Not legal, financial or investment advice. Confirm with the IMSS, your AFORE or a lawyer.) The final amount is set by the IMSS with your certified record, and the AFORE projection depends on markets nobody can predict. This tool recommends no AFORE, fund or product.

## Author

**Benjamín Esponda García**, Mexican lawyer in Mexico City who builds legal tools with AI.

- Site: [pivotek.mx](https://pivotek.mx)
- AI portfolio: [github.com/BEG-lag/portafolio-ia](https://github.com/BEG-lag/portafolio-ia)
- Companion project: [finiquito-mx](https://github.com/BEG-lag/finiquito-mx), finiquito and liquidación under the Ley Federal del Trabajo.
- For lawyers: [Con Criterio](https://concriterio.mx), an AI toolkit for legal practice in Mexico.

Developed with AI assistance (Claude Code). Issues and corrections, especially on legal interpretation, are welcome.

Released under the [MIT license](LICENSE).
