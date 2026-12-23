/**
 * Official economic indicators used by the estimator.
 *
 * Every value below was checked against its official publication on
 * 2026-11-17, and those added later on `INDICATORS_VERIFIED_ON` (see
 * docs/reglas.md for the links). Values that could not be
 * verified are not bundled: pass them as an explicit override instead
 * (`PensionInput.indicators`). Nothing here is a projection.
 */

export interface OfficialSource {
  /** Issuing body. */
  readonly issuer: string;
  /** Title of the publication as printed. */
  readonly title: string;
  /** Publication date in the Diario Oficial de la Federación (YYYY-MM-DD), when verified. */
  readonly dofDate?: string;
  readonly url: string;
  /** Additional official reference, if any. */
  readonly secondaryUrl?: string;
}

export interface MinimumWageEntry {
  /** First day the values apply (YYYY-MM-DD). */
  readonly from: string;
  /** Last day the values apply (YYYY-MM-DD). */
  readonly to: string;
  /**
   * Daily general minimum wage of the area that includes Mexico City (the
   * former Distrito Federal): area A until 2015, single area 2016-2018,
   * "resto del país" since 2019.
   */
  readonly general: string;
  /** Zona Libre de la Frontera Norte (since 2019). Equal to `general` before 2019. */
  readonly zlfn: string;
  readonly source: OfficialSource;
}

export interface UmaEntry {
  readonly from: string;
  readonly to: string;
  /** Daily value of the Unidad de Medida y Actualización. */
  readonly daily: string;
  readonly monthly: string;
  readonly annual: string;
  readonly source: OfficialSource;
}

const CONASAMI = 'Comisión Nacional de los Salarios Mínimos (CONASAMI)';
const INEGI = 'Instituto Nacional de Estadística y Geografía (INEGI)';

/** CONASAMI table with the 2000-2020 historical series by geographic area. */
const CONASAMI_2020: OfficialSource = {
  issuer: CONASAMI,
  title:
    'Salarios mínimos 2020 (incluye el cuadro "Salario mínimo general por áreas geográficas 2000-2020")',
  dofDate: '2019-12-23',
  url: 'https://www.gob.mx/cms/uploads/attachment/file/525061/Tabla_de_salarios_m_nmos_vigentes_apartir_del_01_de_enero_de_2020.pdf',
};

/**
 * General minimum wages (salario mínimo general, SMG). The Ley del Seguro
 * Social of 1973 refers to the "salario mínimo general vigente en el
 * Distrito Federal"; Mexico City belongs to the general zone.
 */
export const MINIMUM_WAGES: readonly MinimumWageEntry[] = [
  { from: '2016-01-01', to: '2016-12-31', general: '73.04', zlfn: '73.04', source: CONASAMI_2020 },
  { from: '2017-01-01', to: '2017-11-30', general: '80.04', zlfn: '80.04', source: CONASAMI_2020 },
  { from: '2017-12-01', to: '2018-12-31', general: '88.36', zlfn: '88.36', source: CONASAMI_2020 },
  { from: '2019-01-01', to: '2019-12-31', general: '102.68', zlfn: '176.72', source: CONASAMI_2020 },
  { from: '2020-01-01', to: '2020-12-31', general: '123.22', zlfn: '185.56', source: CONASAMI_2020 },
  {
    from: '2021-01-01',
    to: '2021-12-31',
    general: '141.70',
    zlfn: '213.39',
    source: {
      issuer: CONASAMI,
      title: 'Salarios mínimos 2021',
      dofDate: '2020-12-23',
      url: 'https://www.gob.mx/cms/uploads/attachment/file/602096/Tabla_de_salarios_m_nimos_vigente_a_partir_de_2021.pdf',
    },
  },
  {
    from: '2022-01-01',
    to: '2022-12-31',
    general: '172.87',
    zlfn: '260.34',
    source: {
      issuer: CONASAMI,
      title: 'Salarios mínimos 2022',
      dofDate: '2021-12-08',
      url: 'https://www.gob.mx/cms/uploads/attachment/file/686336/Tabla_de_Salarios_M_nimos_vigentes_a_partir_del_1_de_enero_de_2022.pdf',
    },
  },
  {
    from: '2023-01-01',
    to: '2023-12-31',
    general: '207.44',
    zlfn: '312.41',
    source: {
      issuer: CONASAMI,
      title: 'Salarios mínimos 2023',
      url: 'https://www.gob.mx/cms/uploads/attachment/file/781941/Tabla_de_Salarios_M_nimos_2023.pdf',
    },
  },
  {
    from: '2024-01-01',
    to: '2024-12-31',
    general: '248.93',
    zlfn: '374.89',
    source: {
      issuer: CONASAMI,
      title: 'Salarios mínimos 2024',
      url: 'https://www.gob.mx/cms/uploads/attachment/file/873886/Tabla_de_Salarios_M_nimos_2024.pdf',
    },
  },
  {
    from: '2025-01-01',
    to: '2025-12-31',
    general: '278.80',
    zlfn: '419.88',
    source: {
      issuer: CONASAMI,
      title:
        'Resolución del H. Consejo de Representantes de la Comisión Nacional de los Salarios Mínimos que fija los salarios mínimos generales y profesionales que habrán de regir a partir del 1 de enero de 2025',
      dofDate: '2024-12-19',
      url: 'https://dof.gob.mx/nota_detalle.php?codigo=5745678&fecha=19/12/2024',
      secondaryUrl: 'https://www.gob.mx/cms/uploads/attachment/file/960832/Tabla_de_Salarios_M_nimos_2025.pdf',
    },
  },
  {
    from: '2026-01-01',
    to: '2026-12-31',
    general: '315.04',
    zlfn: '440.87',
    source: {
      issuer: CONASAMI,
      title:
        'Resolución del H. Consejo de Representantes de la Comisión Nacional de los Salarios Mínimos que fija los salarios mínimos generales y profesionales que habrán de regir a partir del 1 de enero de 2026',
      dofDate: '2025-12-09',
      url: 'https://dof.gob.mx/nota_detalle.php?codigo=5775534&fecha=09/12/2025',
      secondaryUrl: 'https://www.gob.mx/cms/uploads/attachment/file/1041076/Tabla_de_Salarios_M_nimos_2026.pdf',
    },
  },
  {
    from: '2027-01-01',
    to: '2027-12-31',
    general: '348.12',
    zlfn: '462.91',
    source: {
      issuer: CONASAMI,
      title:
        'Resolución del H. Consejo de Representantes de la Comisión Nacional de los Salarios Mínimos que fija los salarios mínimos generales y profesionales que habrán de regir a partir del 1 de enero de 2027',
      dofDate: '2026-12-21',
      url: 'https://sidof.segob.gob.mx/notas/5808309',
    },
  },
];

const INEGI_UMA_PAGE = 'https://www.inegi.org.mx/temas/uma/';

function umaSource(year: number, dofDate?: string, url?: string): OfficialSource {
  return {
    issuer: INEGI,
    title: `Unidad de Medida y Actualización, valor ${year}`,
    ...(dofDate === undefined ? {} : { dofDate }),
    url: url ?? INEGI_UMA_PAGE,
    ...(url === undefined ? {} : { secondaryUrl: INEGI_UMA_PAGE }),
  };
}

/**
 * Unidad de Medida y Actualización (INEGI). The first value took effect with
 * the de-indexation decree (DOF 2016-01-27, in force the next day); since
 * 2017 each value applies from February 1 to January 31.
 */
export const UMA_VALUES: readonly UmaEntry[] = [
  { from: '2016-01-28', to: '2017-01-31', daily: '73.04', monthly: '2220.42', annual: '26645.04', source: umaSource(2016) },
  { from: '2017-02-01', to: '2018-01-31', daily: '75.49', monthly: '2294.90', annual: '27538.80', source: umaSource(2017) },
  { from: '2018-02-01', to: '2019-01-31', daily: '80.60', monthly: '2450.24', annual: '29402.88', source: umaSource(2018) },
  { from: '2019-02-01', to: '2020-01-31', daily: '84.49', monthly: '2568.50', annual: '30822.00', source: umaSource(2019) },
  { from: '2020-02-01', to: '2021-01-31', daily: '86.88', monthly: '2641.15', annual: '31693.80', source: umaSource(2020) },
  { from: '2021-02-01', to: '2022-01-31', daily: '89.62', monthly: '2724.45', annual: '32693.40', source: umaSource(2021) },
  { from: '2022-02-01', to: '2023-01-31', daily: '96.22', monthly: '2925.09', annual: '35101.08', source: umaSource(2022) },
  { from: '2023-02-01', to: '2024-01-31', daily: '103.74', monthly: '3153.70', annual: '37844.40', source: umaSource(2023) },
  {
    from: '2024-02-01',
    to: '2025-01-31',
    daily: '108.57',
    monthly: '3300.53',
    annual: '39606.36',
    source: umaSource(2024, '2024-01-10', 'https://sc.inegi.org.mx/repositorioNormateca/UMA24.pdf'),
  },
  {
    from: '2025-02-01',
    to: '2026-01-31',
    daily: '113.14',
    monthly: '3439.46',
    annual: '41273.52',
    source: umaSource(2025, '2025-01-10', 'https://dof.gob.mx/nota_detalle.php?codigo=5746930&fecha=10/01/2025'),
  },
  {
    from: '2026-02-01',
    to: '2027-01-31',
    daily: '117.31',
    monthly: '3566.22',
    annual: '42794.64',
    source: umaSource(2026, '2026-01-09', 'https://dof.gob.mx/nota_detalle.php?codigo=5778072&fecha=09/01/2026'),
  },
];

export interface InpcEntry {
  /** Month the index refers to, "YYYY-MM". */
  readonly month: string;
  /** General index, base second half of July 2018 = 100. */
  readonly value: string;
  readonly source: OfficialSource;
}

/**
 * Índice Nacional de Precios al Consumidor (INEGI) for the months used to
 * update the pensión garantizada table (LSS art. 170, second paragraph).
 */
export const INPC_VALUES: readonly InpcEntry[] = [
  {
    month: '2019-12',
    // INEGI publishes the two biweekly indices (105.763 and 106.105); the
    // monthly index is their average.
    value: '105.934',
    source: {
      issuer: INEGI,
      title: 'Índice Nacional de Precios al Consumidor, diciembre de 2019 (comunicado del 9 de enero de 2020)',
      url: 'https://www.inegi.org.mx/contenidos/saladeprensa/boletines/2020/inpc_2q/inpc_2q2020_01.pdf',
    },
  },
  {
    month: '2025-12',
    value: '143.042',
    source: {
      issuer: INEGI,
      title: 'Índice Nacional de Precios al Consumidor, diciembre de 2025 (Boletín de indicador 6/26, 8 de enero de 2026)',
      url: 'https://www.inegi.org.mx/contenidos/saladeprensa/boletines/2026/inpc/inpc_2q2026_01.pdf',
    },
  },
];

export interface GuaranteedPensionUpdate {
  /** Period in which the updated amounts are paid (February to January). */
  readonly from: string;
  readonly to: string;
  /** INPC month the amounts are updated to. */
  readonly inpcTo: string;
  /** INPC month the table amounts are expressed in (the table took effect in 2021 and was first updated in February 2021). */
  readonly inpcFrom: string;
}

/**
 * Updates of the pensión garantizada table bundled here. Art. 170 orders an
 * update every February with the INPC; the amounts in the table were first
 * updated in February 2021 with the 2020 inflation, so the cumulative factor
 * for a given year is INPC(December of the previous year) / INPC(December
 * 2019). Only years whose two indices are bundled above are listed.
 */
export const GUARANTEED_PENSION_UPDATES: readonly GuaranteedPensionUpdate[] = [
  { from: '2026-02-01', to: '2027-01-31', inpcFrom: '2019-12', inpcTo: '2025-12' },
];

export interface BienestarCapEntry {
  readonly from: string;
  readonly to: string;
  /** Límite superior, pesos a month. */
  readonly monthly: string;
  readonly source: OfficialSource;
}

const IMSS_FPB: OfficialSource = {
  issuer: 'Instituto Mexicano del Seguro Social (IMSS)',
  title: 'Fondo de Pensiones para el Bienestar: criterios de elegibilidad y límite superior por año',
  url: 'https://www.imss.gob.mx/pensiones/fondo-pensiones-bienestar',
};

/**
 * Upper limit of the complement of the Fondo de Pensiones para el Bienestar
 * (decree DOF 2024-04-30, transitorio Segundo, c): 16,777.68 pesos in 2024,
 * updated every January 1 with the expected inflation. Resolutions since
 * 2024-05-02. The limit of 2027 was not found on 2026-12-23.
 */
export const BIENESTAR_CAPS: readonly BienestarCapEntry[] = [
  { from: '2024-05-02', to: '2024-12-31', monthly: '16777.68', source: IMSS_FPB },
  { from: '2025-01-01', to: '2025-12-31', monthly: '17364.90', source: IMSS_FPB },
  { from: '2026-01-01', to: '2026-12-31', monthly: '17885.85', source: IMSS_FPB },
];

/** Date on which the values above were last checked against the official sources. */
export const INDICATORS_VERIFIED_ON = '2026-12-23';

function findByDate<T extends { from: string; to: string }>(table: readonly T[], isoDate: string): T | undefined {
  // ISO dates compare correctly as strings.
  return table.find((e) => e.from <= isoDate && isoDate <= e.to);
}

export function minimumWageOn(isoDate: string): MinimumWageEntry | undefined {
  return findByDate(MINIMUM_WAGES, isoDate);
}

export function umaOn(isoDate: string): UmaEntry | undefined {
  return findByDate(UMA_VALUES, isoDate);
}

/**
 * How long the last published UMA (or INPC factor) may stand in for the next
 * one, always with a visible warning. The INEGI publishes the UMA in January
 * and it takes effect on February 1, so a copy of this library that has not
 * been updated keeps working for one year, never silently.
 */
function outdatedLast<T extends { from: string; to: string }>(table: readonly T[], isoDate: string): T | undefined {
  const last = table[table.length - 1];
  if (!last || isoDate <= last.to) return undefined;
  const limit = `${String(Number(last.to.slice(0, 4)) + 1)}${last.to.slice(4)}`;
  return isoDate <= limit ? last : undefined;
}

/** The last UMA bundled, for a date up to one year after it expired. */
export function lastUmaBefore(isoDate: string): UmaEntry | undefined {
  return outdatedLast(UMA_VALUES, isoDate);
}

/** The last update of the pensión garantizada bundled, for a date up to one year after it expired. */
export function lastGuaranteedPensionUpdateBefore(isoDate: string): GuaranteedPensionUpdate | undefined {
  return outdatedLast(GUARANTEED_PENSION_UPDATES, isoDate);
}

/** Limit of the Fondo de Pensiones para el Bienestar, or the last one (`outdated`) for a year after it expired. */
export function bienestarCapOn(isoDate: string): { entry: BienestarCapEntry; outdated: boolean } | undefined {
  const inForce = findByDate(BIENESTAR_CAPS, isoDate);
  if (inForce) return { entry: inForce, outdated: false };
  const last = outdatedLast(BIENESTAR_CAPS, isoDate);
  return last && { entry: last, outdated: true };
}

export function inpcOf(month: string): InpcEntry | undefined {
  return INPC_VALUES.find((e) => e.month === month);
}

export function guaranteedPensionUpdateOn(isoDate: string): GuaranteedPensionUpdate | undefined {
  return findByDate(GUARANTEED_PENSION_UPDATES, isoDate);
}
