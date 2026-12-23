import type { Locale } from './types.ts';

type Params = Record<string, string | number>;
type Template = (p: Params) => string;

const s = (p: Params, k: string): string => String(p[k] ?? '');

const labelsEs = {
  basic: 'Cuantía básica',
  increments: 'Incrementos anuales',
  'pension-base': 'Pensión (cuantía básica más incrementos)',
  spouse: 'Asignación familiar: cónyuge o concubina(o)',
  children: 'Asignación familiar: hijos',
  parents: 'Asignación familiar: padres dependientes',
  assistance: 'Ayuda asistencial',
  'care-assistance': 'Ayuda asistencial por necesidad de cuidados',
  'limit-169': 'Límite del 100% del salario promedio',
  vejez: 'Pensión de vejez a los 65 años',
  cesantia: 'Reducción por cesantía en edad avanzada',
  minimum: 'Ajuste a la pensión mínima',
  'increase-11': 'Incremento del 11% (decreto de 2004)',
  'total-vejez': 'Pensión mensual de vejez',
  'total-cesantia': 'Pensión mensual de cesantía en edad avanzada',
  aguinaldo: 'Aguinaldo anual (una mensualidad)',
  'm40-cost': 'Costo mensual estimado de la Modalidad 40',
  'balance-current': 'Saldo actual de la cuenta AFORE',
  contributions: 'Aportaciones proyectadas',
  'housing-contributions': 'Aportación patronal del 5% a vivienda, si no la usas en un crédito',
  returns: 'Rendimientos proyectados',
  'balance-projected': 'Saldo estimado al pensionarte',
  'programmed-withdrawal': 'Retiro programado estimado',
  'guaranteed-complement': 'Complemento hasta la pensión garantizada',
  'guaranteed-pension': 'Pensión garantizada que te correspondería',
  'fpb-complement': 'Complemento del Fondo de Pensiones para el Bienestar (hasta, sin sumar)',
  'lump-sum': 'Retiro del saldo en una sola exhibición (negativa de pensión)',
} as const;

export type LabelId = keyof typeof labelsEs;

const labelsEn: Record<LabelId, string> = {
  basic: 'Basic amount (cuantía básica)',
  increments: 'Annual increments',
  'pension-base': 'Pension (basic amount plus increments)',
  spouse: 'Family allowance: spouse or partner',
  children: 'Family allowance: children',
  parents: 'Family allowance: dependent parents',
  assistance: 'Assistance allowance (ayuda asistencial)',
  'care-assistance': 'Assistance allowance for care needs',
  'limit-169': 'Limit of 100% of the average salary',
  vejez: 'Old-age pension at 65',
  cesantia: 'Reduction for early old age (cesantía)',
  minimum: 'Top-up to the minimum pension',
  'increase-11': '11% increase (2004 decree)',
  'total-vejez': 'Monthly old-age pension',
  'total-cesantia': 'Monthly cesantía pension',
  aguinaldo: 'Annual aguinaldo (one monthly payment)',
  'm40-cost': 'Estimated monthly cost of Modalidad 40',
  'balance-current': 'Current AFORE balance',
  contributions: 'Projected contributions',
  'housing-contributions': '5% employer housing contribution, if not used for a mortgage',
  returns: 'Projected returns',
  'balance-projected': 'Estimated balance at retirement',
  'programmed-withdrawal': 'Estimated programmed withdrawal',
  'guaranteed-complement': 'Top-up to the guaranteed pension',
  'guaranteed-pension': 'Guaranteed pension you would be entitled to',
  'fpb-complement': 'Complement of the Fondo de Pensiones para el Bienestar (up to, not added)',
  'lump-sum': 'Lump-sum withdrawal of the balance (pension denied)',
};

export const LABELS: Record<Locale, Record<LabelId, string>> = { es: labelsEs, en: labelsEn };

const wordsEs = {
  minimumWage: 'SM',
  group: 'grupo',
  andAbove: 'en adelante',
  to: 'a',
  weeks: 'semanas',
  max: 'máx',
  min: 'mín',
  ofAverage: 'del promedio',
  familyAndLimit: 'asignaciones, ayudas y límite',
  years: 'años',
  sumAbove: 'suma de los renglones anteriores',
  oneMonthly: 'una mensualidad de la pensión, una vez al año',
  rcv: 'RCV',
  housing: 'vivienda',
  voluntary: 'voluntarias',
  weeksPerYear: 'semanas al año',
  cuotaSocial: 'cuota social',
  perMonth: 'al mes',
  noContributions: 'sin aportaciones futuras',
  realPerYear: 'real anual (supuesto)',
  real: 'real',
  table: 'tabla',
  column: 'columna',
} as const;

export type WordId = keyof typeof wordsEs;

const wordsEn: Record<WordId, string> = {
  minimumWage: 'MW',
  group: 'group',
  andAbove: 'and above',
  to: 'to',
  weeks: 'weeks',
  max: 'max',
  min: 'min',
  ofAverage: 'of the average',
  familyAndLimit: 'allowances and limit',
  years: 'years',
  sumAbove: 'sum of the rows above',
  oneMonthly: 'one monthly payment of the pension, once a year',
  rcv: 'RCV',
  housing: 'housing',
  voluntary: 'voluntary',
  weeksPerYear: 'weeks a year',
  cuotaSocial: 'cuota social',
  perMonth: 'a month',
  noContributions: 'no future contributions',
  realPerYear: 'real a year (assumption)',
  real: 'real',
  table: 'table',
  column: 'column',
};

export const WORDS: Record<Locale, Record<WordId, string>> = { es: wordsEs, en: wordsEn };

const noticesEs = {
  // ---------------------------------------------------------------- general
  'real-terms': (p: Params) =>
    `Todas las cantidades están en pesos de ${s(p, 'date')} y usan la UMA y el salario mínimo vigentes en esa fecha. Si te pensionas después, los montos nominales serán otros: aquí se suponen constantes en términos reales.`,
  'future-values': (p: Params) =>
    `Te pensionarías el ${s(p, 'date')}, fuera de los valores oficiales publicados; se usaron los vigentes en la fecha del cálculo.`,
  'ley73-not-available': () =>
    'La Ley 73 sólo puede elegirla quien se inscribió en el IMSS antes del 1 de julio de 1997 (LSS 1997, transitorio Tercero). Se omitió ese cálculo.',
  'ley97-pre-reform': (p: Params) =>
    `Una pensión en ${s(p, 'year')} es anterior a la reforma de 2020 (en vigor desde 2021); ese supuesto no se modela.`,
  'uma-outdated': (p: Params) =>
    `[BRECHA DE DATO] Esta versión no tiene la UMA vigente el ${s(p, 'date')}: se usó la última cargada, ${s(p, 'value')} diarios, que rigió hasta el ${s(p, 'until')}. El INEGI la publica en enero y entra en vigor el 1 de febrero. Captúrala en las opciones para un resultado al día.`,
  'pg-outdated': (p: Params) =>
    `[BRECHA DE DATO] La pensión garantizada usa el último factor INPC cargado (${s(p, 'value')}), que rigió hasta el ${s(p, 'until')}. El monto vigente se actualiza cada febrero y será mayor si hubo inflación (LSS 1997 art. 170).`,
  'uma-override': (p: Params) => `Se usó una UMA capturada manualmente: ${s(p, 'value')} diarios.`,
  'minimum-wage-override': (p: Params) => `Se usó un salario mínimo capturado manualmente: ${s(p, 'value')} diarios.`,
  'pg-override': (p: Params) => `Se usó un factor de actualización de la pensión garantizada capturado manualmente: ${s(p, 'value')}.`,
  'compare-ley73': (p: Params) =>
    `Con estos datos, la Ley 73 da ${s(p, 'diff')} más al mes que la Ley 97. La elección se hace al pensionarte y el IMSS debe calcularte ambas (LSS 1997, transitorio Cuarto).`,
  'compare-ley97': (p: Params) =>
    `Con estos datos, la Ley 97 da ${s(p, 'diff')} más al mes que la Ley 73. La elección se hace al pensionarte y el IMSS debe calcularte ambas (LSS 1997, transitorio Cuarto).`,
  'compare-equal': () => 'Con estos datos, ambos regímenes dan la misma pensión mensual.',
  // ---------------------------------------------------------------- Ley 73
  'unit-uma': (p: Params) =>
    `Salario expresado en UMA para ubicar el grupo del art. 167 y para el tope de ${s(p, 'times')} veces: la Segunda Sala de la SCJN resolvió que, por la desindexación del salario mínimo (DOF 27-01-2016), el tope del art. 33 se cuantifica en UMA (amparo directo 1/2023, precedente obligatorio). Puedes cambiarlo a salario mínimo en las opciones.`,
  'unit-minimum-wage': (p: Params) =>
    `Salario expresado en salarios mínimos para el grupo del art. 167 y el tope de ${s(p, 'times')} veces, como dice el texto de la ley. La Segunda Sala de la SCJN sostiene que el tope se cuantifica en UMA (amparo directo 1/2023).`,
  'cap-applied': (p: Params) =>
    `El salario promedio (${s(p, 'average')}) excede el tope de ${s(p, 'times')} veces ${s(p, 'unit')} (${s(p, 'cap')}); se usó el tope (LSS 1973 art. 33; 2a./J. 85/2010, 2a./J. 164/2019).`,
  'reading-cap': (p: Params) =>
    `Criterio por validar: ${s(p, 'a')} al mes con el tope de 10 veces (jurisprudencia 2a./J. 164/2019 y 2a./J. 14/2021) o ${s(p, 'b')} con el de 25 veces que el IMSS aplica en vía administrativa (boletín 064/2020). El IMSS podría otorgarte con 25 y un tribunal ajustar a 10. Consulta al IMSS o a un abogado antes de decidir.`,
  'reading-age': (p: Params) =>
    `Criterio por validar: ${s(p, 'a')} al mes con años cumplidos o ${s(p, 'b')} si se te cuenta un año más. El art. 171 de la LSS de 1973 aumenta un año "cuando la edad los exceda en seis meses"; el procedimiento actual del IMSS habla de años cumplidos. Si tienes seis meses exactos, confirma si el IMSS exige un día más.`,
  'cap-25': () =>
    'Tope de 25 veces: es el criterio que el IMSS aplica en vía administrativa (Consejo Técnico, boletín 064/2020), pero la jurisprudencia de la Segunda Sala fija 10 veces (2a./J. 164/2019, 2a./J. 14/2021) y el IMSS puede ajustar la pensión en juicio.',
  'weeks-short': (p: Params) =>
    `Con ${s(p, 'weeks')} semanas no se alcanzan las ${s(p, 'required')} que exige la Ley 73 (arts. 138 y 145). Puedes seguir cotizando o retirar tu subcuenta de retiro.`,
  'age-short': (p: Params) =>
    `A los ${s(p, 'age')} años no hay pensión de cesantía: se requieren ${s(p, 'required')} años (art. 145).`,
  'ley73-not-entitled': () => 'Sin derecho a pensión de Ley 73 con estos datos.',
  'conservation-ok': (p: Params) =>
    `Conservas tus derechos hasta el ${s(p, 'until')} (una cuarta parte de ${s(p, 'weeks')} semanas = ${s(p, 'days')} días desde la baja, mínimo 12 meses; LSS 1973 art. 182) y cumples la edad antes de esa fecha.`,
  'conservation-lost': (p: Params) =>
    `Tu conservación de derechos vence el ${s(p, 'until')} (${s(p, 'days')} días desde la baja; LSS 1973 art. 182), antes de que cumplas la edad. Para que se reconozcan tus semanas tendrías que volver a cotizar (art. 183: 26 o 52 semanas según la interrupción), por ejemplo en Modalidad 40. Valídalo con el IMSS.`,
  'm40-salary-capped': (p: Params) =>
    `El salario de Modalidad 40 no puede exceder 25 UMA (${s(p, 'cap')}); se usó ese tope (LSS 1997 art. 28).`,
  'm40-salary-over-new-limit': (p: Params) =>
    `Capturaste ${s(p, 'asked')} diarios para Modalidad 40, pero una inscripción desde el 22 de octubre de 2026 permite como máximo tu último salario (${s(p, 'last')}) más una UMA (${s(p, 'value')}): se usaron ${s(p, 'cap')} (acuerdo ACDO.AS2.HCT.101026/302.P.DG, punto Cuarto, DOF 21-10-2026).`,
  'm40-salary-raised': (p: Params) =>
    `Capturaste ${s(p, 'asked')} diarios para Modalidad 40; el salario no puede ser menor que ${s(p, 'minimum')} (tu último salario registrado o un salario mínimo general, el que sea mayor; LSS 1997 art. 218 y acuerdo DOF 21-10-2026). Se usó ese monto.`,
  'm40-new': (p: Params) =>
    `Inscripción nueva en Modalidad 40: desde el 22 de octubre de 2026 puedes registrar entre tu último salario y ese salario más una UMA; tu máximo es ${s(p, 'cap')} diarios. La medida es temporal, mientras el IMSS termina su análisis, y puede cambiar. Sólo cuentan las semanas desde tu solicitud, sin pagos retroactivos, y no aplica a quien cotiza como trabajador independiente (art. 13 fr. I). La prensa reporta suspensiones en juicios de amparo, sin confirmar en una fuente oficial. Confirma con el IMSS antes de pagar.`,
  'm40-before': () =>
    'Inscripción en Modalidad 40 anterior al 22 de octubre de 2026: conservas tus condiciones (hasta 25 UMA) sólo hasta que termine el periodo que contrataste. Después, o si te reinscribes, el máximo es tu último salario más una UMA (acuerdo ACDO.AS2.HCT.101026/302.P.DG, punto Cuarto, DOF 21-10-2026; medida temporal). Si tu periodo termina antes de las semanas que capturaste, este resultado queda alto. Captura sólo las semanas que faltan: las ya pagadas van en tus semanas reconocidas.',
  'm40-late': (p: Params) =>
    `El derecho a pedir la Modalidad 40 se pierde a los cinco años de la baja (LSS 1997 art. 219): el tuyo vence o venció el ${s(p, 'until')}, antes de que empiecen las semanas que capturaste. Sin una nueva alta con un patrón, este resultado no procede.`,
  'm40-not-in-ley97': () =>
    'La estimación de Ley 97 no incluye las cuotas ni las semanas de Modalidad 40: supone sólo las semanas por año que capturaste. Compara ambos regímenes con esa reserva.',
  'conservation-short': (p: Params) =>
    `Ya no cotizas y no capturaste tu fecha de baja. Aunque la baja fuera hoy, tus derechos terminarían el ${s(p, 'until')} (una cuarta parte de ${s(p, 'weeks')} semanas = ${s(p, 'days')} días; LSS 1973 art. 182), antes de que cumplas la edad: el IMSS podría negarte la pensión de arriba si no vuelves a cotizar (art. 183).`,
  'conservation-ask': (p: Params) =>
    `Ya no cotizas y no capturaste tu fecha de baja, así que no se revisó si conservas tus derechos. Duran ${s(p, 'days')} días desde la baja (una cuarta parte de ${s(p, 'weeks')} semanas; LSS 1973 art. 182). Captura la fecha: si ya vencieron, la pensión de arriba no procede sin volver a cotizar (art. 183).`,
  'conservation-reentry-ok': (p: Params) =>
    p['required'] === 0
      ? `Al volver a cotizar se reconocen tus ${s(p, 'weeks')} semanas anteriores: tus derechos están vigentes hasta el ${s(p, 'until')} o la interrupción no pasa de tres años (LSS 1973 arts. 182 y 183).`
      : `Tus derechos vencen el ${s(p, 'until')}, pero al volver a cotizar recuperas tus ${s(p, 'weeks')} semanas anteriores: necesitas ${s(p, 'required')} nuevas y tendrías ${s(p, 'newWeeks')} (LSS 1973 art. 183).`,
  'conservation-reentry-short': (p: Params) =>
    `Tus derechos vencen el ${s(p, 'until')} y al volver a cotizar necesitas ${s(p, 'required')} semanas nuevas para que se reconozcan las ${s(p, 'weeks')} anteriores; con estos datos sólo tendrías ${s(p, 'newWeeks')} (LSS 1973 arts. 182 y 183). El IMSS podría negarte la pensión de arriba.`,
  'm40-average': (p: Params) =>
    `Modalidad 40: ${s(p, 'weeks')} semanas a ${s(p, 'salary')}; ${s(p, 'inAverage')} de ellas entran en las últimas 250. Promedio: ${s(p, 'before')} antes, ${s(p, 'average')} después.`,
  'm40-requirements': (p: Params) =>
    `Modalidad 40 exige 52 semanas en los últimos 5 años antes de la baja y pedirla dentro de los 5 años siguientes (LSS 1997 arts. 218 y 219); el salario no puede ser menor al último registrado. La cuota de ${s(p, 'year')} es ${s(p, 'rate')}% del salario y sube cada año hasta 2030 por la reforma de 2020.`,
  'parents-excluded': () =>
    'Las asignaciones por padres sólo proceden si no hay cónyuge ni hijos con derecho (art. 164 fr. III); no se incluyeron.',
  'children-age': () =>
    'Las asignaciones por hijos duran hasta los 16 años, o hasta los 25 si estudian en planteles del sistema educativo nacional (art. 164).',
  'care-not-cumulative': () =>
    'La ayuda asistencial por necesidad de cuidados (art. 166) no se suma a la de las fracciones IV y V del art. 164; no se incluyó.',
  'care-dictamen': () => 'La ayuda asistencial del art. 166 requiere un dictamen médico del IMSS; el porcentaje es "hasta 20%".',
  'limit-169': (p: Params) =>
    `La pensión con asignaciones y ayudas no puede exceder el 100% del salario promedio, salvo por semanas cotizadas (LSS 1973 art. 169): se limitó a ${s(p, 'limit')}.`,
  'six-month-rule': (p: Params) =>
    `Con la regla de los seis meses (último párrafo del art. 171 en el texto de 1973) la edad de ${s(p, 'age')} años y seis meses o más se tomó como ${s(p, 'used')}.`,
  'minimum-applied': (p: Params) =>
    `La pensión se elevó a la mínima de un salario mínimo mensual, ${s(p, 'minimum')} (LSS 1973 art. 168; decreto de 2001, art. Décimo Cuarto Transitorio, inciso a).`,
  'minimum-published': (p: Params) =>
    `Ya está publicado el salario mínimo que rige desde el ${s(p, 'date')}: ${s(p, 'value')} diarios. Si te pensionas con él, tu pensión no podría ser menor que ${s(p, 'minimum')} al mes. El resultado de arriba usa el salario mínimo de la fecha del cálculo.`,
  'eleven-on-minimum': () =>
    'El 11% se aplicó también sobre la pensión mínima, como lo hace el IMSS (pensión mínima de 1 salario mínimo × 1.11). Puedes cambiarlo en las opciones.',
  'eleven-not-on-minimum': () =>
    'No se aplicó el 11% sobre la pensión mínima (lectura literal del decreto: los incrementos de los incisos a y b no se suman). El IMSS sí lo aplica.',
  'ley73-annual-update': () =>
    'Ya otorgada, la pensión de Ley 73 se actualiza cada febrero con el INPC del año anterior (decreto de 2001, art. Décimo Primero Transitorio).',
  'ley73-afore': () =>
    'Si eliges Ley 73 recibes también el saldo de tu subcuenta de retiro (SAR 92 y retiro 97); lo acumulado en cesantía y vejez pasa al Gobierno Federal (LSS 1997, transitorio Décimo Tercero).',
  // ---------------------------------------------------------------- Ley 97
  'sbc-capped': (p: Params) =>
    `Capturaste un salario base de cotización de ${s(p, 'asked')} diarios y el máximo es de 25 UMA (${s(p, 'cap')}; LSS 1997 art. 28); se usó ese máximo. ¿Es tu salario mensual? Divídelo entre 30.4.`,
  'sbc-raised': (p: Params) =>
    `Capturaste un salario actual de ${s(p, 'asked')} diarios, menor al salario mínimo; se usó el mínimo, ${s(p, 'min')}, porque es la base menor con la que se puede cotizar (LSS 1997 art. 28).`,
  'salary-over-25': (p: Params) =>
    `Capturaste un salario de ${s(p, 'asked')} diarios, más de lo que se puede registrar ante el IMSS (25 UMA, ${s(p, 'cap')}; LSS 1997 art. 28). ¿Es un salario mensual? El dato va por día: con uno mensual, el resultado está equivocado.`,
  'pre-2023': () =>
    'Para años anteriores a 2023 se usó la cuota patronal de 3.150% y no se incluyó la cuota social anterior a la reforma.',
  'weeks-required': (p: Params) =>
    `En ${s(p, 'year')} la pensión de Ley 97 exige ${s(p, 'weeks')} semanas (transitorio Cuarto de la reforma de 2020: 750 en 2021 y 25 más cada año hasta 1,000 en 2031).`,
  'pg-not-updated': () =>
    'No hay factor INPC cargado para esta fecha: la pensión garantizada se muestra en los pesos impresos en la tabla del art. 170 (sin actualizar). Captura el factor para actualizarla.',
  'pg-applies': (p: Params) =>
    `Tu saldo no alcanza para la pensión garantizada (${s(p, 'pg')}): el Gobierno Federal completa la diferencia con cargo a tu cuenta y, agotada ésta, con recursos propios (LSS 1997 arts. 170 a 172).`,
  'renta-vitalicia': () =>
    'La renta vitalicia (art. 157 fr. I) se contrata con una aseguradora e incluye un seguro de sobrevivencia; su monto depende de la cotización de cada aseguradora y no se modela aquí.',
  negativa: (p: Params) =>
    `Con ${s(p, 'weeks')} semanas no se alcanzan las ${s(p, 'required')} exigidas: puedes retirar el saldo en una sola exhibición o seguir cotizando hasta reunirlas (arts. 154 y 162).${p['medical'] === 1 ? ' Con 750 semanas o más conservas la atención médica del seguro de enfermedades y maternidad.' : ''}`,
  'ley97-age-short': (p: Params) =>
    `A los ${s(p, 'age')} años no hay pensión de cesantía (se requieren 60, art. 154). La pensión anticipada sólo procede si la renta vitalicia supera en más de 30% la pensión garantizada (art. 158); no se modela.`,
  housing: () =>
    'El saldo de vivienda no usado en un crédito se transfiere a la AFORE para financiar la pensión (Ley del INFONAVIT art. 40).',
  'housing-not-projected': () =>
    'Falta sumar la aportación patronal del 5% a tu subcuenta de vivienda de aquí al retiro (Ley del INFONAVIT art. 29 fr. II). Si no la usas en un crédito también financia tu pensión (art. 40) y el resultado sería mayor. Puedes incluirla con la casilla de vivienda.',
  'housing-projected': () =>
    'Se sumó la aportación patronal del 5% a vivienda como si nunca la usaras en un crédito, con el mismo rendimiento supuesto para la AFORE; el INFONAVIT paga otro rendimiento (Ley del INFONAVIT arts. 29 fr. II y 40).',
  fpb: (p: Params) =>
    `Aparte de tu pensión, el Fondo de Pensiones para el Bienestar podría pagarte hasta ${s(p, 'upto')} al mes: ${s(p, 'reference')} menos tu pensión de ${s(p, 'pension')}. No está sumado al resultado. Requisitos que publica el IMSS: empezar a cotizar desde el 1 de julio de 1997 y no tener derecho a la Ley 73, 65 años, pensión por vejez, no retirar excedentes de tu cuenta (todo el saldo paga la renta vitalicia) y una pensión menor que tu salario promedio de las últimas 52 semanas, sin contar periodos de Modalidad 40. Depende de la suficiencia del Fondo.${p['assumed'] === 1 ? ` No capturaste ese salario promedio: se usó tu salario actual, ${s(p, 'salary')} diarios.` : ''}`,
  'fpb-cap-outdated': (p: Params) =>
    `[BRECHA DE DATO] El límite del Fondo de Pensiones para el Bienestar se actualiza cada 1 de enero y no se localizó el de este año: se usó el de ${s(p, 'year')}, ${s(p, 'cap')} al mes.`,
  'fpb-no-cap': (p: Params) =>
    `No hay límite cargado del Fondo de Pensiones para el Bienestar para el ${s(p, 'date')}, así que no se estimó ese complemento (existe para resoluciones desde el 2 de mayo de 2024).`,
  'fpb-age': (p: Params) =>
    `El complemento del Fondo de Pensiones para el Bienestar es sólo para pensiones por vejez, desde los 65 años. A esa edad podría completar tu pensión hasta ${s(p, 'reference')} al mes si cumples los demás requisitos del IMSS.`,
  'fpb-before-1997': () =>
    'El complemento del Fondo de Pensiones para el Bienestar no aplica: el IMSS lo reserva a quien empezó a cotizar desde el 1 de julio de 1997 y no puede elegir la Ley 73.',
  'fpb-none': (p: Params) =>
    `Sin complemento del Fondo de Pensiones para el Bienestar: tu pensión (${s(p, 'pension')}) ya alcanza el salario de referencia (${s(p, 'reference')}).`,
  projection: (p: Params) =>
    `Proyección, no promesa: rendimiento real de ${s(p, 'r')}% anual, crecimiento real del salario de ${s(p, 'g')}%, retiro programado a ${s(p, 'years')} años con ${s(p, 'rp')}% real. Son supuestos editables; no es asesoría de inversión ni recomendación de AFORE.`,
  'cuota-social': () =>
    'La cuota social se proyectó con los montos impresos en el decreto de 2020; se actualizan cada trimestre con el INPC, así que el monto real es mayor. Puedes capturar un factor.',
} as const;

export type NoticeCode = keyof typeof noticesEs;

const noticesEn: Record<NoticeCode, Template> = {
  'real-terms': (p) =>
    `All amounts are in pesos of ${s(p, 'date')} and use the UMA and minimum wage in force on that date. If you retire later, nominal amounts will differ: they are assumed constant in real terms.`,
  'future-values': (p) =>
    `You would retire on ${s(p, 'date')}, beyond the published official values; the values in force on the estimate date were used.`,
  'ley73-not-available': () =>
    'Only people first registered with the IMSS before July 1, 1997 can choose Ley 73 (LSS 1997, transitorio Tercero). That estimate was skipped.',
  'ley97-pre-reform': (p) =>
    `A pension in ${s(p, 'year')} predates the 2020 reform (in force since 2021); that case is not modeled.`,
  'uma-outdated': (p) =>
    `[DATA GAP] This version does not have the UMA in force on ${s(p, 'date')}: the last one bundled was used, ${s(p, 'value')} a day, in force until ${s(p, 'until')}. The INEGI publishes it in January and it takes effect on February 1. Enter it in the options for an up-to-date result.`,
  'pg-outdated': (p) =>
    `[DATA GAP] The guaranteed pension uses the last INPC factor bundled (${s(p, 'value')}), in force until ${s(p, 'until')}. The amount is updated every February and will be higher if there was inflation (LSS 1997 art. 170).`,
  'uma-override': (p) => `A manually entered UMA was used: ${s(p, 'value')} a day.`,
  'minimum-wage-override': (p) => `A manually entered minimum wage was used: ${s(p, 'value')} a day.`,
  'pg-override': (p) => `A manually entered update factor for the guaranteed pension was used: ${s(p, 'value')}.`,
  'compare-ley73': (p) =>
    `With these inputs, Ley 73 pays ${s(p, 'diff')} more a month than Ley 97. You choose when you retire, and the IMSS must compute both (LSS 1997, transitorio Cuarto).`,
  'compare-ley97': (p) =>
    `With these inputs, Ley 97 pays ${s(p, 'diff')} more a month than Ley 73. You choose when you retire, and the IMSS must compute both (LSS 1997, transitorio Cuarto).`,
  'compare-equal': () => 'With these inputs, both regimes pay the same monthly pension.',
  'unit-uma': (p) =>
    `Salary expressed in UMA to place the art. 167 group and for the ${s(p, 'times')}-times cap: the SCJN Segunda Sala held that, after the de-indexation of the minimum wage (DOF 2016-01-27), the cap of art. 33 is measured in UMA (amparo directo 1/2023, binding precedent). You can switch to minimum wages in the options.`,
  'unit-minimum-wage': (p) =>
    `Salary expressed in minimum wages for the art. 167 group and the ${s(p, 'times')}-times cap, as the statute reads. The SCJN Segunda Sala holds that the cap is measured in UMA (amparo directo 1/2023).`,
  'cap-applied': (p) =>
    `The average salary (${s(p, 'average')}) exceeds the cap of ${s(p, 'times')} times the ${s(p, 'unit')} (${s(p, 'cap')}); the cap was used (LSS 1973 art. 33; 2a./J. 85/2010, 2a./J. 164/2019).`,
  'reading-cap': (p) =>
    `Not settled: ${s(p, 'a')} a month with the cap of 10 times (jurisprudence 2a./J. 164/2019 and 2a./J. 14/2021) or ${s(p, 'b')} with the 25 times the IMSS applies administratively (press release 064/2020). The IMSS could grant 25 and a court adjust it to 10. Ask the IMSS or a lawyer before you decide.`,
  'reading-age': (p) =>
    `Not settled: ${s(p, 'a')} a month with completed years or ${s(p, 'b')} if one more year is counted. Art. 171 of the 1973 LSS adds a year "when the age exceeds them by six months"; the current IMSS procedure speaks of completed years. With exactly six months, confirm whether the IMSS asks for one more day.`,
  'cap-25': () =>
    'Cap of 25 times: the IMSS applies it administratively (Consejo Técnico, press release 064/2020), but Segunda Sala jurisprudence sets 10 times (2a./J. 164/2019, 2a./J. 14/2021) and the IMSS may adjust the pension in court.',
  'weeks-short': (p) =>
    `${s(p, 'weeks')} weeks fall short of the ${s(p, 'required')} Ley 73 requires (arts. 138 and 145). You can keep contributing or withdraw your retiro subaccount.`,
  'age-short': (p) => `At ${s(p, 'age')} there is no cesantía pension: it requires age ${s(p, 'required')} (art. 145).`,
  'ley73-not-entitled': () => 'No Ley 73 pension with these inputs.',
  'conservation-ok': (p) =>
    `Your rights are kept until ${s(p, 'until')} (a quarter of ${s(p, 'weeks')} weeks = ${s(p, 'days')} days from the baja, at least 12 months; LSS 1973 art. 182), and you reach the age before that date.`,
  'conservation-lost': (p) =>
    `Your conservation of rights ends on ${s(p, 'until')} (${s(p, 'days')} days from the baja; LSS 1973 art. 182), before you reach the age. To have your weeks recognized you would need to contribute again (art. 183: 26 or 52 weeks depending on the gap), for example under Modalidad 40. Check with the IMSS.`,
  'm40-salary-capped': (p) => `The Modalidad 40 salary cannot exceed 25 UMA (${s(p, 'cap')}); the cap was used (LSS 1997 art. 28).`,
  'm40-salary-over-new-limit': (p) =>
    `You entered ${s(p, 'asked')} a day for Modalidad 40, but an enrollment since October 22, 2026 allows at most your last salary (${s(p, 'last')}) plus one UMA (${s(p, 'value')}): ${s(p, 'cap')} was used (agreement ACDO.AS2.HCT.101026/302.P.DG, item Cuarto, DOF 2026-10-21).`,
  'm40-salary-raised': (p) =>
    `You entered ${s(p, 'asked')} a day for Modalidad 40; the salary cannot be lower than ${s(p, 'minimum')} (your last registered salary or one general minimum wage, whichever is higher; LSS 1997 art. 218 and agreement DOF 2026-10-21). That amount was used.`,
  'm40-new': (p) =>
    `New enrollment in Modalidad 40: since October 22, 2026 you may register from your last salary up to that salary plus one UMA; your maximum is ${s(p, 'cap')} a day. The measure is temporary, while the IMSS finishes its review, and may change. Only weeks from your application count, with no retroactive payments, and it does not apply to people who contribute as independent workers (art. 13 fr. I). The press reports suspensions in amparo suits, not confirmed in an official source. Confirm with the IMSS before you pay.`,
  'm40-before': () =>
    'Enrollment in Modalidad 40 before October 22, 2026: you keep your conditions (up to 25 UMA) only until the period you contracted ends. After that, or if you enroll again, the maximum is your last salary plus one UMA (agreement ACDO.AS2.HCT.101026/302.P.DG, item Cuarto, DOF 2026-10-21; temporary measure). If your period ends before the weeks you entered, this result is too high. Enter only the weeks still to be paid: those already paid belong in your recognized weeks.',
  'm40-late': (p) =>
    `The right to apply for Modalidad 40 is lost five years after the baja (LSS 1997 art. 219): yours ends or ended on ${s(p, 'until')}, before the weeks you entered begin. Without a new job registration, this result does not apply.`,
  'm40-not-in-ley97': () =>
    'The Ley 97 estimate leaves out the contributions and weeks of Modalidad 40: it assumes only the weeks a year you entered. Compare both regimes with that in mind.',
  'conservation-short': (p) =>
    `You no longer contribute and did not enter the date of your baja. Even if it were today, your rights would end on ${s(p, 'until')} (a quarter of ${s(p, 'weeks')} weeks = ${s(p, 'days')} days; LSS 1973 art. 182), before you reach the age: the IMSS could deny the pension above unless you contribute again (art. 183).`,
  'conservation-ask': (p) =>
    `You no longer contribute and did not enter the date of your baja, so your conservation of rights was not checked. It lasts ${s(p, 'days')} days from the baja (a quarter of ${s(p, 'weeks')} weeks; LSS 1973 art. 182). Enter the date: if your rights have ended, the pension above is not due unless you contribute again (art. 183).`,
  'conservation-reentry-ok': (p) =>
    p['required'] === 0
      ? `When you contribute again your ${s(p, 'weeks')} earlier weeks are recognized: your rights last until ${s(p, 'until')} or the gap is three years at most (LSS 1973 arts. 182 and 183).`
      : `Your rights end on ${s(p, 'until')}, but contributing again recovers your ${s(p, 'weeks')} earlier weeks: you need ${s(p, 'required')} new ones and would have ${s(p, 'newWeeks')} (LSS 1973 art. 183).`,
  'conservation-reentry-short': (p) =>
    `Your rights end on ${s(p, 'until')} and, when you contribute again, you need ${s(p, 'required')} new weeks to have the ${s(p, 'weeks')} earlier ones recognized; with these inputs you would have only ${s(p, 'newWeeks')} (LSS 1973 arts. 182 and 183). The IMSS could deny the pension above.`,
  'm40-average': (p) =>
    `Modalidad 40: ${s(p, 'weeks')} weeks at ${s(p, 'salary')}; ${s(p, 'inAverage')} of them fall within the last 250. Average: ${s(p, 'before')} before, ${s(p, 'average')} after.`,
  'm40-requirements': (p) =>
    `Modalidad 40 requires 52 weeks in the 5 years before the baja and applying within 5 years after it (LSS 1997 arts. 218 and 219); the salary cannot be lower than the last one registered. The ${s(p, 'year')} rate is ${s(p, 'rate')}% of the salary and rises every year until 2030 under the 2020 reform.`,
  'parents-excluded': () =>
    'Allowances for parents apply only without an entitled spouse or children (art. 164 fr. III); they were not included.',
  'children-age': () => 'Allowances for children last until age 16, or 25 while studying in the national education system (art. 164).',
  'care-not-cumulative': () =>
    'The care allowance (art. 166) does not add to those of art. 164 fr. IV and V; it was not included.',
  'care-dictamen': () => 'The art. 166 allowance requires an IMSS medical opinion; the percentage is "up to 20%".',
  'limit-169': (p) =>
    `The pension with allowances cannot exceed 100% of the average salary, except through contribution weeks (LSS 1973 art. 169): it was limited to ${s(p, 'limit')}.`,
  'six-month-rule': (p) =>
    `Under the six-month rule (last paragraph of art. 171 in the 1973 text), an age of ${s(p, 'age')} years and six months or more was taken as ${s(p, 'used')}.`,
  'minimum-applied': (p) =>
    `The pension was raised to the minimum of one monthly minimum wage, ${s(p, 'minimum')} (LSS 1973 art. 168; 2001 decree, art. Décimo Cuarto Transitorio, inciso a).`,
  'minimum-published': (p) =>
    `The minimum wage in force from ${s(p, 'date')} is already published: ${s(p, 'value')} a day. If you retire under it, your pension could not be lower than ${s(p, 'minimum')} a month. The result above uses the minimum wage of the estimate date.`,
  'eleven-on-minimum': () =>
    'The 11% was also applied on the minimum pension, as the IMSS does (minimum pension of 1 minimum wage × 1.11). You can change it in the options.',
  'eleven-not-on-minimum': () =>
    'The 11% was not applied on the minimum pension (literal reading of the decree: the increases of incisos a and b do not add up). The IMSS does apply it.',
  'ley73-annual-update': () =>
    'Once granted, a Ley 73 pension is updated every February with the previous year INPC (2001 decree, art. Décimo Primero Transitorio).',
  'ley73-afore': () =>
    'If you choose Ley 73 you also receive your retiro subaccount (SAR 92 and retiro 97); the cesantía y vejez savings go to the Federal Government (LSS 1997, transitorio Décimo Tercero).',
  'sbc-capped': (p) =>
    `You entered a salario base de cotización of ${s(p, 'asked')} a day and the maximum is 25 UMA (${s(p, 'cap')}; LSS 1997 art. 28); that maximum was used. Is it your monthly salary? Divide it by 30.4.`,
  'sbc-raised': (p) =>
    `You entered a current salary of ${s(p, 'asked')} a day, below the minimum wage; the minimum, ${s(p, 'min')}, was used because it is the lowest base that can be registered (LSS 1997 art. 28).`,
  'salary-over-25': (p) =>
    `You entered a salary of ${s(p, 'asked')} a day, more than can be registered with the IMSS (25 UMA, ${s(p, 'cap')}; LSS 1997 art. 28). Is it a monthly salary? The figure is per day: with a monthly one, the result is wrong.`,
  'pre-2023': () => 'For years before 2023 the 3.150% employer rate was used and the pre-reform cuota social was not included.',
  'weeks-required': (p) =>
    `In ${s(p, 'year')} a Ley 97 pension requires ${s(p, 'weeks')} weeks (transitorio Cuarto of the 2020 reform: 750 in 2021 plus 25 a year up to 1,000 in 2031).`,
  'pg-not-updated': () =>
    'No INPC factor is bundled for this date: the guaranteed pension is shown in the pesos printed in the art. 170 table (not updated). Enter the factor to update it.',
  'pg-applies': (p) =>
    `Your balance does not fund the guaranteed pension (${s(p, 'pg')}): the Federal Government tops it up, first from your account and then with its own funds (LSS 1997 arts. 170 to 172).`,
  'renta-vitalicia': () =>
    'An annuity (renta vitalicia, art. 157 fr. I) is bought from an insurer together with survivors insurance; its amount depends on each insurer quote and is not modeled here.',
  negativa: (p) =>
    `${s(p, 'weeks')} weeks fall short of the ${s(p, 'required')} required: you may withdraw the balance in one payment or keep contributing until you reach them (arts. 154 and 162).${p['medical'] === 1 ? ' With 750 weeks or more you keep medical care from the health and maternity insurance.' : ''}`,
  'ley97-age-short': (p) =>
    `At ${s(p, 'age')} there is no cesantía pension (age 60 is required, art. 154). An early pension is possible only if the annuity exceeds the guaranteed pension by more than 30% (art. 158); not modeled.`,
  housing: () => 'Housing savings not used for a mortgage are transferred to the AFORE to fund the pension (Ley del INFONAVIT art. 40).',
  'housing-not-projected': () =>
    'The 5% employer contribution to your housing subaccount until retirement is not included (Ley del INFONAVIT art. 29 fr. II). If you do not use it for a mortgage it also funds your pension (art. 40) and the result would be higher. You can include it with the housing checkbox.',
  'housing-projected': () =>
    'The 5% employer housing contribution was added as if you never used it for a mortgage, with the return assumed for the AFORE; the INFONAVIT pays a different return (Ley del INFONAVIT arts. 29 fr. II and 40).',
  fpb: (p) =>
    `Apart from your pension, the Fondo de Pensiones para el Bienestar could pay you up to ${s(p, 'upto')} a month: ${s(p, 'reference')} minus your pension of ${s(p, 'pension')}. It is not added to the result. Requirements published by the IMSS: first contributions since July 1, 1997 and no right to Ley 73, age 65, an old-age (vejez) pension, no withdrawal of surplus from your account (the whole balance pays for the annuity) and a pension lower than your average salary of the last 52 weeks, without Modalidad 40 periods. It depends on the sufficiency of the Fondo.${p['assumed'] === 1 ? ` You did not enter that average salary: your current one was used, ${s(p, 'salary')} a day.` : ''}`,
  'fpb-cap-outdated': (p) =>
    `[DATA GAP] The limit of the Fondo de Pensiones para el Bienestar is updated every January 1 and the one for this year was not found: the ${s(p, 'year')} limit was used, ${s(p, 'cap')} a month.`,
  'fpb-no-cap': (p) =>
    `No limit of the Fondo de Pensiones para el Bienestar is bundled for ${s(p, 'date')}, so that complement was not estimated (it exists for resolutions since May 2, 2024).`,
  'fpb-age': (p) =>
    `The complement of the Fondo de Pensiones para el Bienestar is only for old-age (vejez) pensions, from age 65. At that age it could raise your pension up to ${s(p, 'reference')} a month if you meet the other IMSS requirements.`,
  'fpb-before-1997': () =>
    'The complement of the Fondo de Pensiones para el Bienestar does not apply: the IMSS reserves it for people who first contributed on or after July 1, 1997 and cannot choose Ley 73.',
  'fpb-none': (p) =>
    `No complement from the Fondo de Pensiones para el Bienestar: your pension (${s(p, 'pension')}) already reaches the reference salary (${s(p, 'reference')}).`,
  projection: (p) =>
    `A projection, not a promise: ${s(p, 'r')}% real annual return, ${s(p, 'g')}% real salary growth, programmed withdrawal over ${s(p, 'years')} years at ${s(p, 'rp')}% real. These are editable assumptions; this is not investment advice nor an AFORE recommendation.`,
  'cuota-social': () =>
    'The cuota social was projected with the amounts printed in the 2020 decree; they are updated every quarter with the INPC, so the real amount is higher. You can enter a factor.',
};

export const NOTICES: Record<Locale, Record<NoticeCode, Template>> = { es: noticesEs, en: noticesEn };
