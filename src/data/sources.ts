/**
 * Legal texts and judicial decisions the rules were written and tested
 * against. All links were consulted on 2026-11-17; the ones of October 2026
 * and later, on 2026-12-23.
 */

export interface LawSource {
  readonly id: string;
  readonly title: string;
  /** Publication or decision date, YYYY-MM-DD. */
  readonly date: string;
  readonly url: string;
}

export const LAW_SOURCES: readonly LawSource[] = [
  {
    id: 'lss97',
    title: 'Ley del Seguro Social vigente (última reforma DOF 15-01-2026), Cámara de Diputados',
    date: '2026-01-15',
    url: 'https://www.diputados.gob.mx/LeyesBiblio/pdf/LSS.pdf',
  },
  {
    id: 'reform2020',
    title: 'Decreto por el que se reforman, adicionan y derogan diversas disposiciones de la Ley del Seguro Social y de la Ley de los Sistemas de Ahorro para el Retiro',
    date: '2020-12-16',
    url: 'https://dof.gob.mx/nota_detalle.php?codigo=5607729&fecha=16/12/2020',
  },
  {
    id: 'lss73',
    title: 'Ley del Seguro Social (DOF 12-03-1973)',
    date: '1973-03-12',
    url: 'https://sidof.segob.gob.mx/notas/4606014',
  },
  {
    id: 'reform1990',
    title: 'Decreto por el que se reforma, adiciona y deroga diversos artículos de la Ley del Seguro Social (arts. 167 a 169)',
    date: '1990-12-27',
    url: 'https://sidof.segob.gob.mx/notas/4695817',
  },
  {
    id: 'reform2001',
    title: 'Decreto que reforma y adiciona diversas disposiciones de la Ley del Seguro Social (transitorios Décimo Primero y Décimo Cuarto)',
    date: '2001-12-20',
    url: 'https://www.diputados.gob.mx/LeyesBiblio/ref/lss/LSS_ref03_20dic01.pdf',
  },
  {
    id: 'reform2004',
    title: 'Decreto por el que se reforman y adicionan los artículos Décimo Cuarto y Vigésimo Cuarto transitorios del decreto de 2001 (factor 1.11)',
    date: '2004-01-05',
    url: 'https://www.diputados.gob.mx/LeyesBiblio/ref/lss/LSS_ref04_05ene04.pdf',
  },
  {
    id: 'desindexacion',
    title: 'Decreto en materia de desindexación del salario mínimo (UMA)',
    date: '2016-01-27',
    url: 'https://dof.gob.mx/nota_detalle.php?codigo=5423663&fecha=27/01/2016',
  },
  {
    id: 'ad1-2023',
    title: 'SCJN, Segunda Sala, amparo directo 1/2023: el tope de diez veces del art. 33 LSS 1973 se cuantifica en UMA',
    date: '2023-04-19',
    url: 'https://www2.scjn.gob.mx/juridica/engroses/2/2023/1/2_307164_6491_firmado.pdf',
  },
  {
    id: 'ct90-2021',
    title: 'SCJN, Segunda Sala, contradicción de tesis 90/2021 (jurisprudencia 2a./J. 14/2021 (11a.)): tope de diez veces',
    date: '2021-09-08',
    url: 'https://www2.scjn.gob.mx/juridica/engroses/2/2021/4/2_282386_5417_firmado.pdf',
  },
  {
    id: 'ct78-2017',
    title: 'SCJN, Segunda Sala, contradicción de tesis 78/2017: el factor 1.11 no tiene límite máximo',
    date: '2017-08-09',
    url: 'https://www2.scjn.gob.mx/juridica/engroses/2/2017/4/2_212227_3303.doc',
  },
  {
    id: 'imss-064-2020',
    title: 'IMSS, boletín 064/2020: el H. Consejo Técnico ratifica el criterio de 25 salarios mínimos',
    date: '2020-02-06',
    url: 'https://www.imss.gob.mx/prensa/archivo/202002/064',
  },
  {
    id: 'imss-9220',
    title: 'IMSS, Procedimiento para la certificación del derecho a pensión, clave 9220-003-330 (versión consultada)',
    date: '2026-11-17',
    url: 'https://www.imss.gob.mx/sites/all/statics/pdf/procedimientos/9220-003-330.pdf',
  },
  {
    id: 'm40-2026',
    title: 'IMSS, H. Consejo Técnico, acuerdo ACDO.AS2.HCT.101026/302.P.DG: medida temporal para la continuación voluntaria (Modalidad 40)',
    date: '2026-10-21',
    url: 'https://sidof.segob.gob.mx/notas/5801708',
  },
  {
    id: 'fpb-2024',
    title: 'Decreto que crea el Fondo de Pensiones para el Bienestar, transitorio Segundo, inciso c) (reproducido en la LFPRH)',
    date: '2024-04-30',
    url: 'https://www.diputados.gob.mx/LeyesBiblio/pdf/LFPRH.pdf',
  },
  {
    id: 'imss-fpb',
    title: 'IMSS, Fondo de Pensiones para el Bienestar: requisitos, cálculo y límite superior (página consultada)',
    date: '2026-12-23',
    url: 'https://www.imss.gob.mx/pensiones/fondo-pensiones-bienestar',
  },
  {
    id: 'linfonavit',
    title: 'Ley del INFONAVIT (última reforma DOF 21-02-2025), arts. 29 fr. II y 40',
    date: '2025-02-21',
    url: 'https://www.diputados.gob.mx/LeyesBiblio/pdf/LIFNVT.pdf',
  },
];
