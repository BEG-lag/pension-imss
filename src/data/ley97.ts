/**
 * Statutory tables of the current Ley del Seguro Social (DOF 1995-12-21, in
 * force since 1997-07-01) after the reform published in the DOF on
 * 2020-12-16 (in force since 2021-01-01).
 *
 * Sources (see docs/reglas.md):
 *  - Text in force, last reform DOF 2026-01-15, Cámara de Diputados:
 *    https://www.diputados.gob.mx/LeyesBiblio/pdf/LSS.pdf
 *  - Decree of 2020-12-16: https://dof.gob.mx/nota_detalle.php?codigo=5607729&fecha=16/12/2020
 */

/**
 * Salary bands of art. 168 fr. II a) and fr. IV. Band 0 is "1.00 SM" (the
 * minimum wage); band 1 is "1.01 SM a 1.50 UMA"; bands 2 to 6 run in steps
 * of 0.50 UMA up to 4.00 UMA; band 7 is "4.01 UMA en adelante".
 */
export const BAND_UPPER_UMA: readonly (string | null)[] = [null, '1.50', '2.00', '2.50', '3.00', '3.50', '4.00', null];

/**
 * Employer cuota for cesantía en edad avanzada y vejez, percent of the salario
 * base de cotización, by calendar year and band. 2021-2022: 3.150% for every
 * band (transitorio Segundo, fr. I). 2023-2030: gradual table of transitorio
 * Segundo. From 2031: art. 168 fr. II a) (equal to the 2030 column).
 */
export const EMPLOYER_CV_RATES: Readonly<Record<number, readonly string[]>> = {
  2023: ['3.150', '3.281', '3.575', '3.751', '3.869', '3.953', '4.016', '4.241'],
  2024: ['3.150', '3.413', '4.000', '4.353', '4.588', '4.756', '4.882', '5.331'],
  2025: ['3.150', '3.544', '4.426', '4.954', '5.307', '5.559', '5.747', '6.422'],
  2026: ['3.150', '3.676', '4.851', '5.556', '6.026', '6.361', '6.613', '7.513'],
  2027: ['3.150', '3.807', '5.276', '6.157', '6.745', '7.164', '7.479', '8.603'],
  2028: ['3.150', '3.939', '5.701', '6.759', '7.464', '7.967', '8.345', '9.694'],
  2029: ['3.150', '4.070', '6.126', '7.360', '8.183', '8.770', '9.211', '10.784'],
  2030: ['3.150', '4.202', '6.552', '7.962', '8.902', '9.573', '10.077', '11.875'],
};

/** Employer cuota 2021-2022 (transitorio Segundo, fr. I). */
export const EMPLOYER_CV_RATE_2021_2022 = '3.150';

/**
 * Cuota social paid by the Federal Government per day of salary (art. 168
 * fr. IV), pesos as printed in the decree. Bands 0 to 6 (up to 4 UMA); no
 * cuota social above 4 UMA from 2024. The amounts are updated every quarter
 * with the INPC; the updated amounts are not published in the DOF, so they
 * are scaled by `cuotaSocialFactor` (default 1, a conservative choice).
 */
export const CUOTA_SOCIAL: readonly string[] = ['10.75', '10.00', '9.25', '8.50', '7.75', '7.00', '6.25'];

/** 2023 only (transitorio Tercero): cuota social for 4.01 to 7.09 UMA. */
export const CUOTA_SOCIAL_2023_HIGH: readonly { upTo: string; amount: string }[] = [
  { upTo: '5.00', amount: '2.45' },
  { upTo: '6.00', amount: '1.80' },
  { upTo: '7.09', amount: '1.00' },
];

export const LEY97 = {
  /** Art. 154: cesantía from 60. */
  cesantiaAge: 60,
  /** Art. 162: vejez at 65. */
  vejezAge: 65,
  /** Arts. 154 and 162 after the 2020 reform. */
  weeksRequiredFinal: 1000,
  /** Transitorio Cuarto (2020): 750 weeks in 2021, plus 25 a year until 1,000 in 2031. */
  weeksRequired2021: 750,
  weeksStepPerYear: 25,
  /** Art. 154, fourth paragraph: medical care with at least 750 weeks if the pension is denied. */
  weeksForMedicalCare: 750,
  /** Art. 168 fr. I: retiro, employer. */
  retiroPercent: '2',
  /** Art. 168 fr. II b): worker cuota for cesantía y vejez. */
  workerCvPercent: '1.125',
  /** Art. 147: invalidez y vida, employer and worker (used for Modalidad 40). */
  ivEmployerPercent: '1.75',
  ivWorkerPercent: '0.625',
  /** Art. 25, second paragraph: medical care of pensioners, employer and worker shares (Modalidad 40). */
  pensionerCareEmployerPercent: '1.05',
  pensionerCareWorkerPercent: '0.375',
  /** Art. 28: upper limit of the salario base de cotización, 25 times (read as UMA since 2016). */
  sbcCapTimes: 25,
  /**
   * Agreement ACDO.AS2.HCT.101026/302.P.DG of the IMSS Consejo Técnico (DOF
   * 2026-10-21): Modalidad 40 enrollments from this date may register the last
   * salary, or up to that salary plus one UMA. Temporary measure.
   */
  modalidad40NewRuleFrom: '2026-10-22',
  /** Art. 219: years from the baja to apply for the continuación voluntaria. */
  modalidad40ApplicationYears: 5,
  /** Ley del INFONAVIT art. 29 fr. II: employer contribution to the housing subaccount, percent of the SBC. */
  housingEmployerPercent: '5',
  /** Art. 158: early pension if the annuity exceeds the guaranteed pension by more than 30%. */
  earlyPensionMarginPercent: 30,
} as const;

/**
 * Rows of the pensión garantizada table (art. 170): average salario base de
 * cotización in UMA. Row 0 is "1 SM a 1.99 UMA"; row 4 is "5.0 UMA en
 * adelante".
 */
export const GUARANTEED_PENSION_ROWS: readonly { from: string; to: string | null }[] = [
  { from: '0', to: '2' },
  { from: '2', to: '3' },
  { from: '3', to: '4' },
  { from: '4', to: '5' },
  { from: '5', to: null },
];

/**
 * Pensión garantizada mensual en pesos (art. 170, DOF 2020-12-16), by row,
 * age (60, 61, 62, 63, 64, 65 o más) and column of weeks (1,000, 1,025, ...,
 * 1,250 o más). The transitional table of transitorio Cuarto repeats the same
 * amounts and shifts the weeks of each column by year (750 in 2021 for the
 * first column, 1,000 from 2031).
 */
export const GUARANTEED_PENSION_TABLE: readonly (readonly (readonly number[])[])[] = [
  [
    [2622, 2716, 2809, 2903, 2997, 3090, 3184, 3278, 3371, 3465, 3559],
    [2660, 2753, 2847, 2941, 3034, 3128, 3221, 3315, 3409, 3502, 3596],
    [2697, 2791, 2884, 2978, 3072, 3165, 3259, 3353, 3446, 3540, 3634],
    [2734, 2828, 2922, 3015, 3109, 3203, 3296, 3390, 3484, 3577, 3671],
    [2772, 2866, 2959, 3053, 3147, 3240, 3334, 3427, 3521, 3615, 3708],
    [2809, 2903, 2997, 3090, 3184, 3278, 3371, 3465, 3559, 3652, 3746],
  ],
  [
    [3409, 3530, 3652, 3774, 3896, 4017, 4139, 4261, 4383, 4504, 4626],
    [3457, 3579, 3701, 3823, 3944, 4066, 4188, 4310, 4431, 4553, 4675],
    [3506, 3628, 3750, 3871, 3993, 4115, 4237, 4358, 4480, 4602, 4724],
    [3555, 3677, 3798, 3920, 4042, 4164, 4285, 4407, 4529, 4651, 4772],
    [3604, 3725, 3847, 3969, 4091, 4212, 4334, 4456, 4577, 4699, 4821],
    [3652, 3774, 3896, 4017, 4139, 4261, 4383, 4504, 4626, 4748, 4870],
  ],
  [
    [4195, 4345, 4495, 4645, 4795, 4945, 5094, 5244, 5394, 5544, 5694],
    [4255, 4405, 4555, 4705, 4855, 5005, 5154, 5304, 5454, 5604, 5754],
    [4315, 4465, 4615, 4765, 4915, 5064, 5214, 5364, 5514, 5664, 5814],
    [4375, 4525, 4675, 4825, 4975, 5124, 5274, 5424, 5574, 5724, 5874],
    [4435, 4585, 4735, 4885, 5034, 5184, 5334, 5484, 5634, 5784, 5933],
    [4495, 4645, 4795, 4945, 5094, 5244, 5394, 5544, 5694, 5844, 5993],
  ],
  [
    [4982, 5160, 5338, 5516, 5694, 5872, 6050, 6228, 6405, 6583, 6761],
    [5053, 5231, 5409, 5587, 5765, 5943, 6121, 6299, 6477, 6655, 6832],
    [5124, 5302, 5480, 5658, 5836, 6014, 6192, 6370, 6548, 6726, 6904],
    [5196, 5373, 5551, 5729, 5907, 6085, 6263, 6441, 6619, 6797, 6975],
    [5267, 5445, 5623, 5801, 5978, 6156, 6334, 6512, 6690, 6868, 7046],
    [5338, 5516, 5694, 5872, 6050, 6228, 6405, 6583, 6761, 6939, 7117],
  ],
  [
    [5769, 5975, 6181, 6387, 6593, 6799, 7005, 7211, 7417, 7623, 7829],
    [5851, 6057, 6263, 6469, 6675, 6881, 7087, 7293, 7499, 7705, 7911],
    [5933, 6140, 6346, 6552, 6758, 6964, 7170, 7376, 7582, 7788, 7994],
    [6016, 6222, 6428, 6634, 6840, 7046, 7252, 7458, 7664, 7870, 8076],
    [6098, 6304, 6510, 6716, 6922, 7128, 7334, 7540, 7746, 7953, 8159],
    [6181, 6387, 6593, 6799, 7005, 7211, 7417, 7623, 7829, 8035, 8241],
  ],
];

/**
 * Weeks of contribution required for a cesantía or vejez pension (and for
 * the pensión garantizada) in a calendar year: transitorio Cuarto of the
 * 2020 decree. Years before 2021 are outside the reform and not modeled.
 */
export function weeksRequiredIn(year: number): number {
  if (!Number.isInteger(year) || year < 2021) throw new RangeError(`weeksRequiredIn: year ${year} is before the 2020 reform`);
  return Math.min(LEY97.weeksRequiredFinal, LEY97.weeksRequired2021 + LEY97.weeksStepPerYear * (year - 2021));
}

/** Employer cuota for cesantía y vejez (percent) for a calendar year and band. */
export function employerCvRate(year: number, band: number): string {
  if (year < 2023) return EMPLOYER_CV_RATE_2021_2022;
  const row = EMPLOYER_CV_RATES[Math.min(year, 2030)];
  const rate = row?.[band];
  if (rate === undefined) throw new RangeError(`employerCvRate: invalid band ${band}`);
  return rate;
}
