/**
 * pension-imss: estimator of the IMSS old-age (vejez) and cesantía en edad
 * avanzada pension under the Ley del Seguro Social of 1973 and the current
 * law (1997, reformed in 2020).
 *
 * Estimación informativa. No constituye asesoría legal, financiera ni de
 * inversión. Confirma con el IMSS, tu AFORE o un abogado.
 */
export { calculatePension } from './calculate.ts';
export { PensionInputError } from './common.ts';
export type {
  Age,
  CalculateOptions,
  IndicatorInfo,
  Ley73Alternative,
  Ley73Reading,
  Ley73ReadingCode,
  Ley73Input,
  Ley73Options,
  Ley73Result,
  Ley97Input,
  Ley97Result,
  LineItem,
  LineKind,
  Locale,
  Modalidad40Enrollment,
  Notice,
  NoticeLevel,
  PensionInput,
  PensionResult,
  ProjectionYear,
  Regime,
  RegimeResult,
  Requirements,
  Zone,
} from './types.ts';
export { ARTICLE_167_TABLE, CESANTIA_PERCENT, LEY73 } from './data/ley73.ts';
export type { Article167Group } from './data/ley73.ts';
export {
  EMPLOYER_CV_RATES,
  CUOTA_SOCIAL,
  GUARANTEED_PENSION_TABLE,
  GUARANTEED_PENSION_ROWS,
  LEY97,
  employerCvRate,
  weeksRequiredIn,
} from './data/ley97.ts';
export {
  MINIMUM_WAGES,
  UMA_VALUES,
  INPC_VALUES,
  GUARANTEED_PENSION_UPDATES,
  BIENESTAR_CAPS,
  INDICATORS_VERIFIED_ON,
  minimumWageOn,
  umaOn,
  lastUmaBefore,
  inpcOf,
  guaranteedPensionUpdateOn,
  lastGuaranteedPensionUpdateBefore,
  bienestarCapOn,
} from './data/indicators.ts';
export type { BienestarCapEntry, MinimumWageEntry, UmaEntry, InpcEntry, OfficialSource, GuaranteedPensionUpdate } from './data/indicators.ts';
export { incrementYears, article167Group, conservationDays, modalidad40Rate } from './ley73.ts';
export { annuityFactor, cuotaSocialPerDay, guaranteedPensionRow } from './ley97.ts';
export { bandOf } from './bands.ts';
export { LAW_SOURCES } from './data/sources.ts';
export type { LawSource } from './data/sources.ts';
export { Rational, q } from './rational.ts';
export type { Decimalish } from './rational.ts';
export { formatCentavos, formatPesos } from './money.ts';
export type { Money } from './money.ts';
