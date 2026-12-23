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
  noPension: 'sin pensión, retiro del saldo de',
  unemployed73: 'LSS 1973 arts. 143 y 145 fr. III',
  unemployed97: 'LSS 1997 art. 154',
  capCriterion: 'Tope del art. 33',
  citedIn: 'citado en el AD 1/2023',
  groupUmaCriterion: 'Grupo del art. 167 en UMA: interpretación de esta herramienta [SUPUESTO], sin criterio de la SCJN localizado',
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
  noPension: 'no pension, withdrawal of the balance of',
  unemployed73: 'LSS 1973 arts. 143 and 145 fr. III',
  unemployed97: 'LSS 1997 art. 154',
  capCriterion: 'Cap of art. 33',
  citedIn: 'cited in AD 1/2023',
  groupUmaCriterion: 'Group of art. 167 in UMA: interpretation of this tool [ASSUMPTION], no SCJN criterion found',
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
  'border-official': (p: Params) =>
    `Zona frontera: el salario mínimo manual (${s(p, 'value')}) se tomó como el general. Para tu zona se usó el oficial de la Frontera Norte del ${s(p, 'date')}, ${s(p, 'used')} diarios.`,
  'border-manual': (p: Params) =>
    `Zona frontera: no hay salario mínimo oficial de la Frontera Norte cargado para el ${s(p, 'date')}, así que se usó también para tu zona el que capturaste (${s(p, 'value')}). El de la frontera es mayor que el general: si capturaste el general, las aportaciones de quien gana el mínimo quedan bajas.`,
  'ley73-missing': () =>
    'Marcaste que te diste de alta antes del 1 de julio de 1997, así que puedes elegir la Ley 73, pero falta tu salario promedio de las últimas 250 semanas: sólo se calculó la Ley 97. Captúralo para comparar las dos antes de decidir.',
  'compare-ley73': (p: Params) =>
    `Con estos datos, la Ley 73 da ${s(p, 'diff')} más al mes que la Ley 97. La elección se hace al pensionarte y el IMSS debe calcularte ambas (LSS 1997, transitorio Cuarto).`,
  'compare-ley97': (p: Params) =>
    `Con estos datos, la Ley 97 da ${s(p, 'diff')} más al mes que la Ley 73. La elección se hace al pensionarte y el IMSS debe calcularte ambas (LSS 1997, transitorio Cuarto).`,
  'compare-equal': () => 'Con estos datos, ambos regímenes dan la misma pensión mensual.',
  // ---------------------------------------------------------------- Ley 73
  'unit-uma': () =>
    'El tope del art. 33 se midió en UMA: la Segunda Sala de la SCJN resolvió que el de diez veces se cuantifica así (amparo directo 1/2023, párr. 178, precedente obligatorio). También se usó la UMA para ubicar tu salario en un grupo del art. 167, pero eso es una interpretación de esta herramienta [SUPUESTO]: el artículo habla del Salario Mínimo General y esa sentencia no menciona el art. 167 ni los grupos. Puedes cambiar cada unidad en las opciones.',
  'unit-group-minimum-wage': () =>
    'El tope del art. 33 se midió en UMA, como resolvió la Segunda Sala de la SCJN (amparo directo 1/2023, párr. 178), y tu salario se ubicó en el grupo del art. 167 en salarios mínimos, como dice el texto del artículo.',
  'unit-minimum-wage': () =>
    'El grupo del art. 167 y el tope del art. 33 se midieron en salarios mínimos, como dice el texto de la ley. Sobre el tope, la Segunda Sala de la SCJN resolvió que las diez veces se cuantifican en UMA (amparo directo 1/2023, párr. 178).',
  'cap-applied': (p: Params) =>
    `El salario promedio (${s(p, 'average')}) excede el tope de ${s(p, 'times')} veces ${s(p, 'unit')} (${s(p, 'cap')}); se usó el tope (LSS 1973 art. 33; 2a./J. 85/2010, 2a./J. 164/2019).`,
  'reading-unit': (p: Params) =>
    `Criterio por validar, la unidad del grupo de salario: ${s(p, 'a')} al mes con el grupo del art. 167 en UMA (interpretación de esta herramienta [SUPUESTO]) o ${s(p, 'b')} con el grupo en salarios mínimos, como dice el artículo.${p['c'] ? ` Con el tope también en salarios mínimos serían ${s(p, 'c')}.` : ''} La Segunda Sala de la SCJN resolvió que el tope del art. 33 se mide en UMA (amparo directo 1/2023), pero esa sentencia no menciona el art. 167 ni los grupos. Consulta al IMSS o a un abogado antes de decidir.`,
  'reading-limit': (p: Params) =>
    `Criterio por validar: ${s(p, 'a')} al mes si el límite del 100% del salario promedio (LSS 1973 art. 169) se aplica antes del porcentaje por edad del art. 171, como lo hace esta herramienta, o ${s(p, 'b')} si se aplica después, sobre la pensión ya reducida. La ley no dice el orden. Confírmalo con el IMSS.`,
  'reading-cap': (p: Params) =>
    `Criterio por validar: ${s(p, 'a')} al mes con el tope de 10 veces o ${s(p, 'b')} con el de 25 que el IMSS aplica en vía administrativa (boletín 064/2020). La Segunda Sala de la SCJN resolvió que a quien se pensiona con la Ley 73 se le aplica el de 10 veces del art. 33, y no el de 25 del art. 28 de la LSS de 1997 (amparo directo 1/2023, párrs. 171 a 176, que cita la 2a./J. 164/2019 y la 2a./J. 85/2010). El IMSS podría otorgarte con 25 y ajustar a 10 después. Consulta al IMSS o a un abogado antes de decidir.`,
  'reading-age': (p: Params) =>
    `Criterio por validar: ${s(p, 'a')} al mes con años cumplidos o ${s(p, 'b')} si se te cuenta un año más. El art. 171 de la LSS de 1973 aumenta un año "cuando la edad los exceda en seis meses"; el procedimiento actual del IMSS habla de años cumplidos. Si tienes seis meses exactos, confirma si el IMSS exige un día más.`,
  'cap-25': () =>
    'Tope de 25 veces: es el criterio que el IMSS aplica en vía administrativa (Consejo Técnico, boletín 064/2020). La Segunda Sala de la SCJN resolvió que a la pensión de Ley 73 se le aplican 10 veces y no 25 (amparo directo 1/2023, párrs. 174 y 176), y que el IMSS puede ajustar una pensión otorgada sin ese tope (párr. 177).',
  'weeks-short': (p: Params) =>
    `Con ${s(p, 'weeks')} semanas no se alcanzan las ${s(p, 'required')} que exige la Ley 73 (arts. 138 y 145). Puedes seguir cotizando o retirar tu subcuenta de retiro.`,
  'age-short': (p: Params) =>
    `A los ${s(p, 'age')} años no hay pensión de cesantía: se requieren ${s(p, 'required')} años (art. 145).`,
  'ley73-not-entitled': () => 'Sin derecho a pensión de Ley 73 con estos datos.',
  'conservation-ok': (p: Params) =>
    `Conservas tus derechos hasta el ${s(p, 'until')} (una cuarta parte de ${s(p, 'weeks')} semanas = ${s(p, 'days')} días desde la baja; LSS 1973 art. 182) y cumples la edad antes de esa fecha. El mínimo es de doce meses en la ley y de 364 días en la práctica del IMSS (procedimiento 9220-003-330).`,
  'conservation-lost': (p: Params) =>
    `Tu conservación de derechos vence el ${s(p, 'until')} (${s(p, 'days')} días desde la baja; LSS 1973 art. 182), antes de que cumplas la edad. Para que se reconozcan tus semanas tendrías que volver a cotizar (art. 183: 26 o 52 semanas según la interrupción), por ejemplo en Modalidad 40. Valídalo con el IMSS.`,
  'conservation-age-reached': (p: Params) =>
    `Tu conservación de derechos vence o venció el ${s(p, 'until')} (${s(p, 'days')} días desde la baja; LSS 1973 art. 182) y tu pensión sería después. Pero dentro de ese plazo cumples o ya tenías 60 años (hacia el ${s(p, 'd60')})${p['d65'] ? ` y 65 años (hacia el ${s(p, 'd65')})` : ''}, la edad que piden los arts. 138 y 145. Esta herramienta no afirma que conserves el derecho ni que lo hayas perdido: es un punto por validar con el IMSS o con un abogado, con tu acta de nacimiento y tu fecha de baja. La fecha de cumpleaños es aproximada porque sólo se captura la edad.`,
  'conservation-age-unclear': (p: Params) =>
    `Tu conservación de derechos vence o venció el ${s(p, 'until')} (${s(p, 'days')} días desde la baja; LSS 1973 art. 182) y con los datos capturados cumples 60 años entre el ${s(p, 'from')} y el ${s(p, 'd60')}: según tu día exacto de nacimiento, pudo ser antes o después de ese vencimiento, y eso puede cambiar la conclusión. No se afirma que conserves el derecho ni que lo hayas perdido. Valídalo con el IMSS.`,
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
    `Ya no cotizas y no capturaste tu fecha de baja. Aunque la baja fuera hoy, tus derechos terminarían el ${s(p, 'until')} (una cuarta parte de ${s(p, 'weeks')} semanas = ${s(p, 'days')} días; LSS 1973 art. 182), antes de la fecha en que te pensionarías: el IMSS podría negarte la pensión de arriba si no vuelves a cotizar (art. 183).`,
  'conservation-ask': (p: Params) =>
    `Ya no cotizas y no capturaste tu fecha de baja, así que no se revisó si conservas tus derechos. Duran ${s(p, 'days')} días desde la baja (una cuarta parte de ${s(p, 'weeks')} semanas; LSS 1973 art. 182). Captura la fecha: si ya vencieron, el IMSS podría negarte la pensión de arriba si no vuelves a cotizar (art. 183).`,
  'conservation-no-weeks': (p: Params) =>
    `Con estos datos no habrá semanas nuevas antes de pensionarte y no capturaste tu fecha de baja, así que no se revisó si conservas tus derechos. Si sigues cotizando hasta ese día, no te afecta. Si ya no cotizas, captura la fecha de tu última baja: los derechos duran ${s(p, 'days')} días desde entonces (una cuarta parte de ${s(p, 'weeks')} semanas; LSS 1973 art. 182) y, si ya vencieron, el IMSS podría negarte la pensión de arriba.`,
  'conservation-reentry-ok': (p: Params) =>
    p['required'] === 0
      ? `Al volver a cotizar se reconocen tus ${s(p, 'weeks')} semanas anteriores: tus derechos están vigentes hasta el ${s(p, 'until')} o la interrupción no pasa de tres años (LSS 1973 arts. 182 y 183).`
      : `Tus derechos vencen el ${s(p, 'until')}, pero al volver a cotizar recuperas tus ${s(p, 'weeks')} semanas anteriores: necesitas ${s(p, 'required')} nuevas y tendrías ${s(p, 'newWeeks')} (LSS 1973 art. 183).`,
  'conservation-reentry-short': (p: Params) =>
    `Tus derechos vencen el ${s(p, 'until')} y al volver a cotizar necesitas ${s(p, 'required')} semanas nuevas para que se reconozcan las ${s(p, 'weeks')} anteriores; con estos datos sólo tendrías ${s(p, 'newWeeks')} (LSS 1973 arts. 182 y 183). El IMSS podría negarte la pensión de arriba.`,
  'm40-ignored': () =>
    'Capturaste datos de Modalidad 40 pero no las semanas que pagarás: no se usaron y el resultado no incluye Modalidad 40. Captura las semanas y el salario para incluirla.',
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
    `Ya está publicado el salario mínimo que rige desde el ${s(p, 'date')}: ${s(p, 'value')} diarios. Si te pensionas con él, tu pensión no podría ser menor que ${s(p, 'minimum')} al mes, con la opción elegida para el 11%. El resultado de arriba usa el salario mínimo de la fecha del cálculo.`,
  'cesantia-unemployed': (p: Params) =>
    `La cesantía en edad avanzada exige además quedar privado de trabajo remunerado (${s(p, 'basis')}): si sigues trabajando, la pensión no procede. La herramienta no lo comprueba.`,
  'eleven-on-minimum': (p: Params) =>
    `Criterio por validar: ${s(p, 'a')} al mes si el 11% se aplica también sobre la pensión mínima, como en este resultado, o ${s(p, 'b')} con la lectura literal del decreto (reformado en 2004), que no suma los incrementos de los incisos a) y b). No se localizó un documento oficial del IMSS que confirme el primer importe [BRECHA DE DATO]. Pregunta al IMSS cuál paga.`,
  'eleven-not-on-minimum': (p: Params) =>
    `Criterio por validar: ${s(p, 'a')} al mes si el 11% se aplica también sobre la pensión mínima, o ${s(p, 'b')} con la lectura literal del decreto (los incrementos de los incisos a y b no se suman), como en este resultado. No se localizó un documento oficial del IMSS que confirme el primer importe [BRECHA DE DATO]. Pregunta al IMSS cuál paga.`,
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
  'year-change': (p: Params) =>
    `Sólo se captura tu edad, no tu fecha de nacimiento: podrías cumplir ${s(p, 'age')} años en ${s(p, 'before')} o ya en ${s(p, 'year')}, y las semanas exigidas suben cada 1 de enero. En ${s(p, 'before')} se piden ${s(p, 'weeksBefore')}: ${s(p, 'a')}. En ${s(p, 'year')} se piden ${s(p, 'weeksAfter')}: ${s(p, 'b')}. El resultado de arriba usa ${s(p, 'year')}. Si cumples antes del 1 de enero, revisa con el IMSS si te conviene pedir la pensión ese año (transitorio Cuarto de la reforma de 2020).`,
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
    `Proyección, no promesa: rendimiento real de ${s(p, 'r')}% anual, neto de comisiones de la AFORE, crecimiento real del salario de ${s(p, 'g')}%, retiro programado a ${s(p, 'years')} años con ${s(p, 'rp')}% real. Son supuestos editables; no es asesoría de inversión ni recomendación de AFORE.`,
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
  'border-official': (p) =>
    `Border zone: the manual minimum wage (${s(p, 'value')}) was taken as the general one. For your zone the official Northern border wage of ${s(p, 'date')} was used, ${s(p, 'used')} a day.`,
  'border-manual': (p) =>
    `Border zone: no official Northern border minimum wage is bundled for ${s(p, 'date')}, so the one you entered (${s(p, 'value')}) was used for your zone too. The border wage is higher than the general one: if you entered the general one, the contributions of someone earning the minimum are too low.`,
  'ley73-missing': () =>
    'You marked a registration before July 1, 1997, so you can choose Ley 73, but your average salary of the last 250 weeks is missing: only Ley 97 was estimated. Enter it to compare both before you decide.',
  'compare-ley73': (p) =>
    `With these inputs, Ley 73 pays ${s(p, 'diff')} more a month than Ley 97. You choose when you retire, and the IMSS must compute both (LSS 1997, transitorio Cuarto).`,
  'compare-ley97': (p) =>
    `With these inputs, Ley 97 pays ${s(p, 'diff')} more a month than Ley 73. You choose when you retire, and the IMSS must compute both (LSS 1997, transitorio Cuarto).`,
  'compare-equal': () => 'With these inputs, both regimes pay the same monthly pension.',
  'unit-uma': () =>
    'The cap of art. 33 was measured in UMA: the SCJN Segunda Sala held that the 10-times cap is quantified that way (amparo directo 1/2023, para. 178, binding precedent). The UMA was also used to place your salary in a group of art. 167, but that is an interpretation of this tool [ASSUMPTION]: the article speaks of the Salario Mínimo General, and that ruling does not mention art. 167 or the groups. You can change each unit in the options.',
  'unit-group-minimum-wage': () =>
    'The cap of art. 33 was measured in UMA, as the SCJN Segunda Sala held (amparo directo 1/2023, para. 178), and your salary was placed in the art. 167 group in minimum wages, as the article reads.',
  'unit-minimum-wage': () =>
    'The art. 167 group and the art. 33 cap were measured in minimum wages, as the statute reads. On the cap, the SCJN Segunda Sala held that the 10 times are quantified in UMA (amparo directo 1/2023, para. 178).',
  'cap-applied': (p) =>
    `The average salary (${s(p, 'average')}) exceeds the cap of ${s(p, 'times')} times the ${s(p, 'unit')} (${s(p, 'cap')}); the cap was used (LSS 1973 art. 33; 2a./J. 85/2010, 2a./J. 164/2019).`,
  'reading-unit': (p) =>
    `Not settled, the unit of the salary group: ${s(p, 'a')} a month with the art. 167 group in UMA (an interpretation of this tool [ASSUMPTION]) or ${s(p, 'b')} with the group in minimum wages, as the article reads.${p['c'] ? ` With the cap in minimum wages too it would be ${s(p, 'c')}.` : ''} The SCJN Segunda Sala held that the cap of art. 33 is measured in UMA (amparo directo 1/2023), but that ruling does not mention art. 167 or the groups. Ask the IMSS or a lawyer before you decide.`,
  'reading-limit': (p) =>
    `Not settled: ${s(p, 'a')} a month if the limit of 100% of the average salary (LSS 1973 art. 169) applies before the age percentage of art. 171, as this tool does, or ${s(p, 'b')} if it applies after, to the reduced pension. The law does not state the order. Confirm it with the IMSS.`,
  'reading-cap': (p) =>
    `Not settled: ${s(p, 'a')} a month with the cap of 10 times or ${s(p, 'b')} with the 25 the IMSS applies administratively (press release 064/2020). The SCJN Segunda Sala held that a Ley 73 pension takes the 10 times of art. 33, not the 25 of art. 28 of the 1997 LSS (amparo directo 1/2023, paras. 171 to 176, citing 2a./J. 164/2019 and 2a./J. 85/2010). The IMSS could grant 25 and adjust it to 10 later. Ask the IMSS or a lawyer before you decide.`,
  'reading-age': (p) =>
    `Not settled: ${s(p, 'a')} a month with completed years or ${s(p, 'b')} if one more year is counted. Art. 171 of the 1973 LSS adds a year "when the age exceeds them by six months"; the current IMSS procedure speaks of completed years. With exactly six months, confirm whether the IMSS asks for one more day.`,
  'cap-25': () =>
    'Cap of 25 times: the IMSS applies it administratively (Consejo Técnico, press release 064/2020). The SCJN Segunda Sala held that a Ley 73 pension takes 10 times and not 25 (amparo directo 1/2023, paras. 174 and 176), and that the IMSS may adjust a pension granted without that cap (para. 177).',
  'weeks-short': (p) =>
    `${s(p, 'weeks')} weeks fall short of the ${s(p, 'required')} Ley 73 requires (arts. 138 and 145). You can keep contributing or withdraw your retiro subaccount.`,
  'age-short': (p) => `At ${s(p, 'age')} there is no cesantía pension: it requires age ${s(p, 'required')} (art. 145).`,
  'ley73-not-entitled': () => 'No Ley 73 pension with these inputs.',
  'conservation-ok': (p) =>
    `Your rights are kept until ${s(p, 'until')} (a quarter of ${s(p, 'weeks')} weeks = ${s(p, 'days')} days from the baja; LSS 1973 art. 182), and you reach the age before that date. The minimum is twelve months in the law and 364 days in IMSS practice (procedimiento 9220-003-330).`,
  'conservation-lost': (p) =>
    `Your conservation of rights ends on ${s(p, 'until')} (${s(p, 'days')} days from the baja; LSS 1973 art. 182), before you reach the age. To have your weeks recognized you would need to contribute again (art. 183: 26 or 52 weeks depending on the gap), for example under Modalidad 40. Check with the IMSS.`,
  'conservation-age-reached': (p) =>
    `Your conservation of rights ends or ended on ${s(p, 'until')} (${s(p, 'days')} days from the baja; LSS 1973 art. 182) and your pension would come later. But within that period you reach or already had age 60 (around ${s(p, 'd60')})${p['d65'] ? ` and age 65 (around ${s(p, 'd65')})` : ''}, the age arts. 138 and 145 ask for. This tool does not say that you keep the right or that you lost it: have the IMSS or a lawyer validate it with your birth certificate and the date of your baja. The birthday is approximate because only the age is entered.`,
  'conservation-age-unclear': (p) =>
    `Your conservation of rights ends or ended on ${s(p, 'until')} (${s(p, 'days')} days from the baja; LSS 1973 art. 182), and with these inputs you turn 60 between ${s(p, 'from')} and ${s(p, 'd60')}: depending on your exact birthday it may be before or after that date, which can change the conclusion. This does not say that you keep the right or that you lost it. Check with the IMSS.`,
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
    `You no longer contribute and did not enter the date of your baja. Even if it were today, your rights would end on ${s(p, 'until')} (a quarter of ${s(p, 'weeks')} weeks = ${s(p, 'days')} days; LSS 1973 art. 182), before the date you would retire: the IMSS could deny the pension above unless you contribute again (art. 183).`,
  'conservation-ask': (p) =>
    `You no longer contribute and did not enter the date of your baja, so your conservation of rights was not checked. It lasts ${s(p, 'days')} days from the baja (a quarter of ${s(p, 'weeks')} weeks; LSS 1973 art. 182). Enter the date: if your rights have ended, the IMSS could deny the pension above unless you contribute again (art. 183).`,
  'conservation-no-weeks': (p) =>
    `With these inputs there will be no new weeks before you retire, and you did not enter the date of your baja, so your conservation of rights was not checked. If you keep contributing until that day, it does not affect you. If you no longer contribute, enter the date of your last baja: the rights last ${s(p, 'days')} days from then (a quarter of ${s(p, 'weeks')} weeks; LSS 1973 art. 182) and, if they have ended, the IMSS could deny the pension above.`,
  'conservation-reentry-ok': (p) =>
    p['required'] === 0
      ? `When you contribute again your ${s(p, 'weeks')} earlier weeks are recognized: your rights last until ${s(p, 'until')} or the gap is three years at most (LSS 1973 arts. 182 and 183).`
      : `Your rights end on ${s(p, 'until')}, but contributing again recovers your ${s(p, 'weeks')} earlier weeks: you need ${s(p, 'required')} new ones and would have ${s(p, 'newWeeks')} (LSS 1973 art. 183).`,
  'conservation-reentry-short': (p) =>
    `Your rights end on ${s(p, 'until')} and, when you contribute again, you need ${s(p, 'required')} new weeks to have the ${s(p, 'weeks')} earlier ones recognized; with these inputs you would have only ${s(p, 'newWeeks')} (LSS 1973 arts. 182 and 183). The IMSS could deny the pension above.`,
  'm40-ignored': () =>
    'You entered Modalidad 40 data but not the weeks you will pay: it was not used, and the result does not include Modalidad 40. Enter the weeks and the salary to include it.',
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
    `The minimum wage in force from ${s(p, 'date')} is already published: ${s(p, 'value')} a day. If you retire under it, your pension could not be lower than ${s(p, 'minimum')} a month, with the option chosen for the 11%. The result above uses the minimum wage of the estimate date.`,
  'cesantia-unemployed': (p) =>
    `Cesantía en edad avanzada also requires being out of paid work (${s(p, 'basis')}): if you keep working, the pension is not due. This tool does not check it.`,
  'eleven-on-minimum': (p) =>
    `Not settled: ${s(p, 'a')} a month if the 11% also applies to the minimum pension, as in this result, or ${s(p, 'b')} under the literal reading of the decree (reformed in 2004), which does not add up the increases of incisos a) and b). No official IMSS document confirming the first amount was found [DATA GAP]. Ask the IMSS which one it pays.`,
  'eleven-not-on-minimum': (p) =>
    `Not settled: ${s(p, 'a')} a month if the 11% also applies to the minimum pension, or ${s(p, 'b')} under the literal reading of the decree (the increases of incisos a and b do not add up), as in this result. No official IMSS document confirming the first amount was found [DATA GAP]. Ask the IMSS which one it pays.`,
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
  'year-change': (p) =>
    `Only your age is entered, not your birthday: you could turn ${s(p, 'age')} in ${s(p, 'before')} or already in ${s(p, 'year')}, and the weeks required rise every January 1. In ${s(p, 'before')}, ${s(p, 'weeksBefore')} are required: ${s(p, 'a')}. In ${s(p, 'year')}, ${s(p, 'weeksAfter')} are required: ${s(p, 'b')}. The result above uses ${s(p, 'year')}. If your birthday comes before January 1, check with the IMSS whether to claim the pension that year (transitorio Cuarto of the 2020 reform).`,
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
    `A projection, not a promise: ${s(p, 'r')}% real annual return net of fees, ${s(p, 'g')}% real salary growth, programmed withdrawal over ${s(p, 'years')} years at ${s(p, 'rp')}% real. These are editable assumptions; this is not investment advice nor an AFORE recommendation.`,
  'cuota-social': () =>
    'The cuota social was projected with the amounts printed in the 2020 decree; they are updated every quarter with the INPC, so the real amount is higher. You can enter a factor.',
};

export const NOTICES: Record<Locale, Record<NoticeCode, Template>> = { es: noticesEs, en: noticesEn };
