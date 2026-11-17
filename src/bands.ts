import { BAND_UPPER_UMA } from './data/ley97.ts';
import { q, type Rational } from './rational.ts';

/**
 * Contribution band of art. 168 fr. II a) and fr. IV (LSS 1997) for a daily
 * salario base de cotización. Band 0 is a salary equal to the minimum wage
 * of the area; above it, the band follows the salary in UMA rounded to two
 * decimals (1.51 to 2.00 UMA, 2.01 to 2.50 UMA, ...). Since 2019 the minimum
 * wage exceeds 1.50 UMA, so band 1 ("1.01 SM a 1.50 UMA") is empty in
 * practice.
 */
export function bandOf(sbc: Rational, minimumWage: Rational, uma: Rational): number {
  if (sbc.lte(minimumWage)) return 0;
  const times = sbc.div(uma).round(2);
  let band = 1;
  while (band < BAND_UPPER_UMA.length - 1) {
    const upper = BAND_UPPER_UMA[band];
    if (upper && times.lte(q(upper))) return band;
    band++;
  }
  return band;
}
