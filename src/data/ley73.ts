/**
 * Statutory tables of the Ley del Seguro Social published in the DOF on
 * 1973-03-12 ("Ley 73"), abrogated on 1997-07-01 but still applicable to
 * people first registered before that date who choose it (LSS 1997,
 * transitorio Tercero).
 *
 * Sources (see docs/reglas.md):
 *  - Art. 167 as reformed by the decree published in the DOF on 1990-12-27
 *    (in force 1991-01-01): https://sidof.segob.gob.mx/notas/4695817
 *  - Arts. 138, 145, 164, 166, 171 and 182, text published in the DOF on
 *    1973-03-12: https://sidof.segob.gob.mx/notas/4606014
 */

export interface Article167Group {
  /** Upper bound of the group in "veces" the reference unit; null for the open top group. */
  readonly upTo: string | null;
  /** Cuantía básica, percent of the average salary. */
  readonly basicPercent: string;
  /** Incremento anual, percent of the average salary per year beyond 500 weeks. */
  readonly incrementPercent: string;
}

/**
 * Art. 167 (DOF 1990-12-27): "Grupo de salario en veces el salario mínimo
 * general para el D.F." with the cuantía básica and the incremento anual.
 * The printed table lists 22 groups and 22 pairs of percentages; they are
 * paired in order ("hasta 1" with 80.00% and 0.563%; "de 6.01 al límite
 * superior establecido" with 13.00% and 2.450%).
 */
export const ARTICLE_167_TABLE: readonly Article167Group[] = [
  { upTo: '1.00', basicPercent: '80.00', incrementPercent: '0.563' },
  { upTo: '1.25', basicPercent: '77.11', incrementPercent: '0.814' },
  { upTo: '1.50', basicPercent: '58.18', incrementPercent: '1.178' },
  { upTo: '1.75', basicPercent: '49.23', incrementPercent: '1.430' },
  { upTo: '2.00', basicPercent: '42.67', incrementPercent: '1.615' },
  { upTo: '2.25', basicPercent: '37.65', incrementPercent: '1.756' },
  { upTo: '2.50', basicPercent: '33.68', incrementPercent: '1.868' },
  { upTo: '2.75', basicPercent: '30.48', incrementPercent: '1.958' },
  { upTo: '3.00', basicPercent: '27.83', incrementPercent: '2.033' },
  { upTo: '3.25', basicPercent: '25.60', incrementPercent: '2.096' },
  { upTo: '3.50', basicPercent: '23.70', incrementPercent: '2.149' },
  { upTo: '3.75', basicPercent: '22.07', incrementPercent: '2.195' },
  { upTo: '4.00', basicPercent: '20.65', incrementPercent: '2.235' },
  { upTo: '4.25', basicPercent: '19.39', incrementPercent: '2.271' },
  { upTo: '4.50', basicPercent: '18.29', incrementPercent: '2.302' },
  { upTo: '4.75', basicPercent: '17.30', incrementPercent: '2.330' },
  { upTo: '5.00', basicPercent: '16.41', incrementPercent: '2.355' },
  { upTo: '5.25', basicPercent: '15.61', incrementPercent: '2.377' },
  { upTo: '5.50', basicPercent: '14.88', incrementPercent: '2.398' },
  { upTo: '5.75', basicPercent: '14.22', incrementPercent: '2.416' },
  { upTo: '6.00', basicPercent: '13.62', incrementPercent: '2.433' },
  { upTo: null, basicPercent: '13.00', incrementPercent: '2.450' },
];

/**
 * Art. 171: the cesantía pension is this percentage of the old-age pension
 * the insured would have received at 65, by age when the right is acquired.
 */
export const CESANTIA_PERCENT: Readonly<Record<60 | 61 | 62 | 63 | 64, number>> = {
  60: 75,
  61: 80,
  62: 85,
  63: 90,
  64: 95,
};

export const LEY73 = {
  /** Arts. 138 (vejez) and 145 fr. I (cesantía): 500 weekly contributions. */
  minimumWeeks: 500,
  /** Art. 145 fr. II: cesantía from 60. */
  cesantiaAge: 60,
  /** Art. 138: vejez at 65. */
  vejezAge: 65,
  /** Art. 167: average of the last 250 weeks. */
  averageWeeks: 250,
  /** Art. 167: one annual increment for every 52 weeks beyond the first 500. */
  weeksPerIncrement: 52,
  /** Art. 167 a): a remainder of 13 to 26 weeks earns half an increment. */
  halfIncrementFromWeeks: 13,
  /** Art. 167 b): a remainder of more than 26 weeks earns a full increment. */
  fullIncrementOverWeeks: 26,
  /** Art. 164 fr. I: spouse or concubine, percent of the pension. */
  spousePercent: 15,
  /** Art. 164 fr. II: each child under 16 (or under 25 while studying), percent of the pension. */
  childPercent: 10,
  /** Art. 164 fr. III: each dependent parent, only without spouse and children. */
  parentPercent: 10,
  /** Art. 164 fr. IV: ayuda asistencial without spouse, children or dependent parents. */
  aloneAssistancePercent: 15,
  /** Art. 164 fr. V: ayuda asistencial with a single dependent parent. */
  singleParentAssistancePercent: 10,
  /** Art. 166: ayuda asistencial up to 20% when a medical opinion finds the pensioner needs constant care. */
  careAssistanceMaxPercent: 20,
  /**
   * LSS 1973 art. 33, second paragraph: upper limit of 10 times for the
   * invalidez, vejez, cesantía and muerte insurance (SCJN 2a./J. 85/2010,
   * 2a./J. 164/2019, 2a./J. 14/2021).
   */
  capTimesJurisprudence: 10,
  /** Upper limit applied by the IMSS (H. Consejo Técnico, boletín 064/2020; LSS 1997 art. 28). */
  capTimesImss: 25,
  /**
   * Factor of the artículo Décimo Cuarto Transitorio of the decree published
   * in the DOF on 2001-12-20, as reformed on 2004-01-05, inciso b).
   */
  increaseFactor: '1.11',
  /** Art. 182: rights are kept for a quarter of the time covered by contributions, never less than 12 months. */
  conservationFraction: 4,
} as const;
