<p align="center">
  <a href="https://pivotek.mx"><img src="assets/pivotek-logo.svg" alt="PIVOTEK" width="200"></a>
</p>

<p align="right"><a href="README.md">English</a> · <strong>Español</strong></p>

<p align="center">
  <img src="assets/banner.svg" alt="pension-imss: ¿cuánto me tocará de pensión? Dos barras comparan una pensión de cesantía de Ley 73 de $14,436.68 al mes con una pensión garantizada de Ley 97 de $10,571.45, cada una con su artículo." width="100%" />
</p>

<p align="center">
  <a href="https://github.com/BEG-lag/pension-imss/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/BEG-lag/pension-imss/actions/workflows/ci.yml/badge.svg" /></a>
  <img alt="Sin dependencias en tiempo de ejecución" src="https://img.shields.io/badge/runtime%20deps-0-cfff45?labelColor=0a0c10" />
  <img alt="TypeScript estricto" src="https://img.shields.io/badge/TypeScript-strict-7fd8ff?labelColor=0a0c10" />
  <a href="LICENSE"><img alt="Licencia MIT" src="https://img.shields.io/badge/license-MIT-eceee6?labelColor=0a0c10" /></a>
</p>

# pension-imss

**"¿Cuánto me tocará de pensión?": estimador riguroso de la pensión de vejez y de cesantía en edad avanzada del IMSS con los dos regímenes de la Ley del Seguro Social: la de 1973 ("Ley 73") y la vigente ("Ley 97", con la reforma de 2020).**
Una biblioteca TypeScript sin dependencias y una aplicación web estática. Cada paso trae su fórmula y el artículo que lo sustenta, y los principales puntos que los tribunales o el IMSS leen distinto son opciones explícitas.

- **Aritmética exacta, resultado estimado.** Sin punto flotante: las cantidades son fracciones exactas sobre `BigInt`, redondeadas una vez por concepto con reglas documentadas. El monto oficial puede diferir: lo fija el IMSS con tu historial certificado.
- **Cita sus fuentes.** Cada renglón trae su fundamento (LSS 1973, LSS 1997, decretos de 2001, 2004 y 2020) y los criterios de la SCJN en que se apoya. La UMA, el salario mínimo y el INPC traen su fuente oficial.
- **Honesto con las zonas grises.** UMA o salario mínimo, tope de 10 o 25 veces, la regla de los seis meses y el 11% sobre la pensión mínima son opciones, cada una con su cita. Cuando otro criterio cambia tu pensión de Ley 73, su importe aparece junto al resultado.
- **Avisa antes de que uses el número.** Datos oficiales vencidos, Modalidad 40 con las reglas de octubre de 2026, derechos por vencer y capturas ambiguas se señalan junto al resultado.
- **Las proyecciones se dicen proyecciones.** La proyección de la AFORE usa supuestos editables (rendimiento real, crecimiento del salario, plazo del retiro), nunca un pronóstico, y nunca recomienda una AFORE.
- **Privado por diseño.** La aplicación corre completa en el navegador, funciona sin conexión y no manda tus datos a ningún servidor. Quedan en la dirección de la página después de `#`, parte que el navegador no envía; quien reciba tu liga sí los ve.

**Pruébalo:** https://beg-lag.github.io/pension-imss/ (interfaz en español con botón para inglés).

<p align="center">
  <img src="assets/screenshot-desktop.png" alt="El estimador web: el formulario a la izquierda (edades, semanas, salarios, familia, AFORE) y a la derecha una pensión de Ley 73 de $14,436.68 y una de Ley 97 de $10,571.45 al mes, con el desglose de Ley 73 y su fundamento." width="100%" />
</p>

<details>
<summary>Más capturas: teléfono y un caso de Ley 97 en inglés con la proyección año por año</summary>

<p align="center">
  <img src="assets/screenshot-mobile-form.png" alt="Formulario en teléfono." width="32%" />
  <img src="assets/screenshot-mobile-result.png" alt="Tarjetas de resultado en teléfono." width="32%" />
</p>
<p align="center">
  <img src="assets/screenshot-result-en.png" alt="Resultado de Ley 97 en inglés: saldo AFORE, proyección año por año, retiro programado completado hasta la pensión garantizada y notas del cálculo." width="60%" />
</p>
</details>

## Contenido

- [Inicio rápido](#inicio-rápido)
- [Ejemplo resuelto](#ejemplo-resuelto)
- [Cómo funciona](#cómo-funciona)
- [Reglas y fundamento legal](#reglas-y-fundamento-legal)
- [Puntos debatibles, expuestos como opciones](#puntos-debatibles-expuestos-como-opciones)
- [Redondeo](#redondeo)
- [Valores oficiales](#valores-oficiales)
- [Limitaciones](#limitaciones)
- [Desarrollo](#desarrollo)
- [Advertencia](#advertencia)
- [Autor](#autor)

## Inicio rápido

### Biblioteca

Aún no está publicada en npm. Instálala desde GitHub (se compila al instalar):

```bash
npm install github:BEG-lag/pension-imss
```

```ts
import { calculatePension } from 'pension-imss';

const result = calculatePension({
  asOf: '2026-11-17', // valores oficiales de esa fecha; importes en pesos de esa fecha
  currentAge: { years: 58 },
  retirementAge: { years: 60 }, // cesantía desde los 60, vejez a los 65
  weeks: { current: 1350 }, // + 52 por año hasta pensionarse, por omisión
  registeredBefore1997: true, // puede elegir Ley 73
  ley73: { averageDailySalary: '850', family: { spouse: true } },
  ley97: { lifetimeAverageDailySalary: '700', currentDailySalary: '900', balance: { rcv: '650000' } },
});

result.ley73?.monthlyPension?.formatted; // '$14,436.68'
result.ley97?.monthlyPension?.formatted; // '$10,571.45'
result.ley73?.items[0];
// {
//   id: 'basic',
//   label: 'Cuantía básica',
//   amount: { centavos: 336104, amount: '3361.04', formatted: '$3,361.04' },
//   formula: '$850.00 × 365 × 13.00% ÷ 12 (7.2458 UMA: grupo 6.01 en adelante)',
//   legalBasis: ['LSS 1973 art. 167', 'LSS 1973 art. 33'],
//   criteria: ['Tope del art. 33: Amparo directo 1/2023, Segunda Sala, 19-04-2023 (precedente obligatorio)', ...],
//   ...
// }
result.comparison; // { higher: 'ley73', difference: { formatted: '$3,865.23', ... } }
result.notices; // explicaciones y advertencias, cada una ligada a un artículo o a una resolución
```

Todo está tipado: `PensionInput`, `PensionResult`, `Ley73Result`, `Ley97Result`, `LineItem`, `Notice`. Una entrada inválida lanza `PensionInputError` con el `field` que falló. Para textos en inglés: `calculatePension(input, { locale: 'en' })`.

<details>
<summary>Todas las entradas</summary>

| Campo | Significado | Por omisión |
|---|---|---|
| `asOf` | Fecha del cálculo, `AAAA-MM-DD`. Valores oficiales vigentes ese día; todo importe está en pesos de ese día | obligatorio |
| `currentAge`, `retirementAge` | `{ years, months }` | obligatorio |
| `weeks.current`, `weeks.perYear` | Semanas reconocidas hoy (constancia de semanas cotizadas) y semanas por año hasta pensionarse | `perYear` 52 |
| `registeredBefore1997` | Alta en el IMSS antes del 1 de julio de 1997 (puede elegir Ley 73) | `false` |
| `ley73.averageDailySalary` | Salario promedio diario de las últimas 250 semanas | obligatorio para Ley 73 |
| `ley73.family` | `spouse`, `children` (menores de 16, o de 25 si estudian), `dependentParents` | ninguno |
| `ley73.careAssistancePercent` | Ayuda asistencial del art. 166, hasta 20 | 0 |
| `ley73.modalidad40` | `{ weeks, dailySalary, enrollment, lastDailySalary }` de la continuación voluntaria (art. 218). Las semanas son las últimas antes de pensionarse, sustituyen a las ordinarias y deben caber en el tiempo que falta. `enrollment`: `new` o `before-2026-10-22`; la nueva exige `lastDailySalary` | ninguna; `new` desde el 22-10-2026 |
| `ley73.lastContributionDate` | Última baja, para revisar la conservación de derechos (art. 182) y el reingreso (art. 183) | ninguna, con aviso si `perYear` es 0 |
| `ley97.lifetimeAverageDailySalary` | SBC promedio de toda la afiliación, actualizado con el INPC (renglón de la pensión garantizada) | obligatorio para Ley 97 |
| `ley97.currentDailySalary` | SBC actual, para proyectar aportaciones | el promedio anterior |
| `ley97.lastYearDailySalary` | SBC promedio de las últimas 52 semanas, sin Modalidad 40, para el complemento del Fondo de Pensiones para el Bienestar | el SBC actual, con aviso |
| `ley97.employerHousing` | Suma la aportación patronal del 5% a vivienda, si no se usa en un crédito | `false`, con aviso |
| `ley97.balance` | Saldos `rcv`, `housing` (vivienda) y `voluntary` | 0 |
| `ley97.voluntaryMonthly`, `ley97.zone` | Aportación voluntaria mensual; `general` o `zlfn` | 0, `general` |
| `ley97.assumptions` | `realReturnPercent` (3), `salaryGrowthPercent` (0), `payoutYears` (85 menos la edad, mínimo 15), `payoutRatePercent` (3), `cuotaSocialFactor` (1; de 1 a 3). El rendimiento es neto de comisiones | lo indicado |
| `options.ley73` | `unit`, `groupUnit`, `capTimes`, `ageRounding`, `elevenPercentOnMinimum` (ver abajo) | lo indicado abajo |
| `indicators` | Valores manuales `umaDaily`, `minimumWageDaily`, `guaranteedPensionFactor` (de 1 a 3) | tablas oficiales |

</details>

### Aplicación web

```bash
npm install
npm run dev        # http://localhost:5173/pension-imss/
npm run build:web  # sitio estático en web-dist/ (ruta base /pension-imss/)
```

El resultado es una carpeta estática, sin servidor ni peticiones a terceros: las fuentes tipográficas van incluidas y un service worker pide primero la página al servidor y usa la copia guardada sólo sin conexión o si el servidor falla. La dirección se actualiza mientras escribes (`#f=2026-11-17&e=58&r=60&s=1350&sp=850&sv=700&sb=900&af=650000&a=1&c=1`), así que una estimación se comparte sin nombres, CURP ni NSS, pero con la edad, los salarios y el saldo capturados. Las ligas anteriores al 2026-12-23 llevaban esos datos después de `?`, que sí llega al servidor al abrirlas: siguen funcionando y la página las convierte a `#`. Los números usan punto decimal y coma sólo para miles en pesos y semanas: `850,50`, `1.350` semanas o un factor de `1,350` dan error en su campo, no otra cifra, y una liga con datos ilegibles no calcula nada. "Imprimir o guardar PDF" genera un desglose limpio en blanco y negro. El formulario explica de dónde sale cada número (la constancia de semanas cotizadas del IMSS y el estado de cuenta de la AFORE).

## Ejemplo resuelto

Una persona de 58 años, dada de alta antes de julio de 1997, que se pensiona a los 60 con 1,350 semanas hoy (52 más por año), salario promedio de Ley 73 de $850 diarios, cónyuge y un saldo AFORE de $650,000. El bloque siguiente lo genera [`scripts/readme-example.ts`](scripts/readme-example.ts) con la propia biblioteca, y una prueba falla si el README se desfasa.

<!-- example:start (generated by scripts/readme-example.ts, do not edit) -->
Se pensiona el 2028-11-17 con 1,454 semanas · UMA $117.31 · salario mínimo $315.04 (valores de la fecha del cálculo, 2026-11-17).

**Ley 73 (cesantía a los 60, con cónyuge, opciones por omisión: UMA para el tope y el grupo de salario, tope de 10 veces)**

| Concepto | Fórmula | Fundamento | Importe |
|---|---|---|---:|
| Cuantía básica | `$850.00 × 365 × 13.00% ÷ 12 (7.2458 UMA: grupo 6.01 en adelante)` | LSS 1973 art. 167, LSS 1973 art. 33 | $3,361.04 |
| Incrementos anuales | `(1,454 - 500) = 954 semanas = 18 × 52 + 18 → 18.5; $850.00 × 365 × 18.5 × 2.450% ÷ 12` | LSS 1973 art. 167 | $11,718.40 |
| Pensión (cuantía básica más incrementos) | `$3,361.04 + $11,718.40` | LSS 1973 art. 167 | $15,079.44 |
| Asignación familiar: cónyuge o concubina(o) | `15% × $15,079.44` | LSS 1973 art. 164 fr. I | $2,261.92 |
| Pensión de vejez a los 65 años | `$15,079.44 + asignaciones, ayudas y límite` | LSS 1973 art. 167, LSS 1973 art. 164, LSS 1973 art. 169 | $17,341.36 |
| Reducción por cesantía en edad avanzada | `-25% × $17,341.36 (60 años = 75%)` | LSS 1973 art. 171 | -$4,335.34 |
| Incremento del 11% (decreto de 2004) | `11% × $13,006.02` | Decreto DOF 20-12-2001, art. Décimo Cuarto Transitorio, inc. b) (reformado DOF 05-01-2004) | $1,430.66 |
| **Pensión mensual de cesantía en edad avanzada** | `suma de los renglones anteriores` | LSS 1973 art. 145, LSS 1973 art. 171 | **$14,436.68** |

**Ley 97 (proyección AFORE con los supuestos por omisión: rendimiento real de 3%, salario constante en términos reales, retiro programado a 25 años al 3%)**

| Concepto | Fórmula | Fundamento | Importe |
|---|---|---|---:|
| Saldo actual de la cuenta AFORE | `RCV $650,000.00 + vivienda $0.00 + voluntarias $0.00` | LSS 1997 art. 159 fr. I | $650,000.00 |
| _Aportaciones proyectadas_ | `2 años, 52 semanas al año: SBC $900.00 × (2% + 8.469% → 9.560% + 1.125%)` | LSS 1997 art. 168, Decreto DOF 16-12-2020, transitorios Segundo y Tercero | _$79,754.80_ |
| _Rendimientos proyectados_ | `3% real anual (supuesto)` | LSS 1997 art. 159 fr. I | _$40,727.55_ |
| _Saldo estimado al pensionarte_ | `$650,000.00 + $79,754.80 + $40,727.55` | LSS 1997 art. 159 fr. I | _$770,482.35_ |
| _Retiro programado estimado_ | `$770,482.35 × 0.057428 ÷ 12 (25 años, 3% real)` | LSS 1997 art. 157 fr. II, LSS 1997 art. 159 fr. V, LSS 1997 art. 194 | _$3,687.26_ |
| Complemento hasta la pensión garantizada | `$10,571.45 (tabla: 5.0+ UMA, 60 años, columna 11/11 → $7,829.00 × 1.350294 (INPC)) - $3,687.26` | LSS 1997 art. 170, LSS 1997 art. 172, Decreto DOF 16-12-2020, transitorio Cuarto | $6,884.19 |
| **Pensión mensual de cesantía en edad avanzada** | `suma de los renglones anteriores` | LSS 1997 art. 154, LSS 1997 art. 157 | **$10,571.45** |

Criterio por validar, la unidad del grupo de salario: $14,436.68 al mes con el grupo del art. 167 en UMA (interpretación de esta herramienta [SUPUESTO]) o $16,510.42 con el grupo en salarios mínimos, como dice el artículo. La Segunda Sala de la SCJN resolvió que el tope del art. 33 se mide en UMA (amparo directo 1/2023), pero esa sentencia no menciona el art. 167 ni los grupos. Consulta al IMSS o a un abogado antes de decidir.

Con estos datos, la Ley 73 da $3,865.23 más al mes que la Ley 97. La elección se hace al pensionarte y el IMSS debe calcularte ambas (LSS 1997, transitorio Cuarto).
<!-- example:end -->

El cálculo a mano de este caso, renglón por renglón, está en [`test/worked-examples.test.ts`](test/worked-examples.test.ts) junto con seis casos más (pensión mínima, tope de 10 o 25 veces, límite del art. 169, negativa de pensión de Ley 97, pensión garantizada en la transición y Modalidad 40) y el ejemplo del IMSS de conservación de derechos.

## Cómo funciona

```mermaid
flowchart TD
  IN["Entradas: edades, semanas, salarios, familia, saldo AFORE"] --> Y{"¿Alta antes del 1-jul-1997?"}
  Y -->|sí| L73["Ley 73"]
  Y -->|"no (o también)"| L97["Ley 97"]
  L73 --> AVG["Promedio de las últimas 250 semanas<br/>(+ Modalidad 40) con tope de 10 UMA<br/>(art. 33; SCJN)"]
  AVG --> G["Grupo en veces la UMA<br/>tabla del art. 167: % básico + incrementos por 52 semanas"]
  G --> FAM["+ asignaciones familiares / ayuda asistencial (arts. 164, 166)<br/>límite del 100% del salario (art. 169)"]
  FAM --> CES["x % de cesantía por edad (art. 171)"]
  CES --> MIN["piso: 1 salario mínimo (art. 168; decreto 2001 inc. a)"]
  MIN --> F11["x 1.11 (decreto 2001, reformado 2004, inc. b)"]
  L97 --> REQ["Semanas exigidas por año<br/>750 en 2021 ... 1,000 en 2031"]
  L97 --> PROJ["Proyección AFORE<br/>2% + CyV patronal 2023-2030 + 1.125% + cuota social<br/>(supuestos)"]
  PROJ --> RP["Retiro programado (anualidad, supuestos)"]
  REQ --> PG["Tabla de pensión garantizada (art. 170)<br/>x actualización INPC"]
  RP --> MAX["Pensión = máx(retiro programado, garantizada)<br/>o retiro único si faltan semanas"]
  PG --> MAX
  F11 --> CMP["Comparación de ambos regímenes"]
  MAX --> CMP
```

El núcleo es una función pura, [`calculatePension`](src/calculate.ts), sobre dos motores ([`src/ley73.ts`](src/ley73.ts), [`src/ley97.ts`](src/ley97.ts)), aritmética racional exacta ([`src/rational.ts`](src/rational.ts)), fechas civiles sin zonas horarias ([`src/dates.ts`](src/dates.ts)) y las tablas oficiales ([`src/data/`](src/data)).

## Reglas y fundamento legal

El reglamento completo, con ligas, fechas de consulta (2026-11-17 y 2026-12-23) y semáforo VERDE / AMARILLO / ROJO por regla, está en [`docs/reglas.md`](docs/reglas.md). Resumen:

| Paso | Regla implementada | Fundamento |
|---|---|---|
| Quién puede elegir Ley 73 | Alta antes del 1-jul-1997; el IMSS debe calcular ambos regímenes a petición | LSS 1997 transitorios Tercero y Cuarto |
| Requisitos Ley 73 | 500 semanas; cesantía a los 60 y sin trabajo remunerado (no se comprueba, se avisa), vejez a los 65 | LSS 1973 arts. 138, 143, 145 |
| Salario promedio | Promedio diario de las últimas 250 semanas (1,750 días) | LSS 1973 art. 167 |
| Tope | 10 veces la unidad por omisión; 25 como opción. Si el tope influye se muestran ambos importes | LSS 1973 art. 33; SCJN AD 1/2023; 2a./J. 85/2010, 2a./J. 164/2019, 2a./J. 14/2021; IMSS boletín 064/2020 |
| Unidad del tope | UMA por omisión; salario mínimo como opción | Decreto de desindexación (DOF 27-01-2016); SCJN AD 1/2023 y AR 266/2022 |
| Unidad del grupo de salario | UMA por omisión, interpretación de esta herramienta [SUPUESTO]; si cambia la pensión se muestra el importe con salarios mínimos | LSS 1973 art. 167 (dice salario mínimo general); decreto de desindexación |
| Cuantía básica e incrementos | Tabla de 22 grupos; un incremento por cada 52 semanas después de 500, medio con 13 a 26 semanas extra | LSS 1973 art. 167 (DOF 27-12-1990) |
| Asignaciones | Cónyuge 15%, cada hijo 10%, padres dependientes 10% cada uno; ayuda asistencial 15% o 10%; hasta 20% por cuidados | LSS 1973 arts. 164, 166 |
| Límite | Pensión con asignaciones hasta el 100% del salario promedio, salvo que la pensión sola lo supere. Se aplica antes del porcentaje por edad; si el orden influye se muestran ambos importes | LSS 1973 art. 169 |
| Cesantía | 75% a los 60 hasta 95% a los 64 de la pensión de vejez | LSS 1973 art. 171 |
| Pensión mínima | Un salario mínimo mensual (x 365 / 12) | LSS 1973 art. 168; decreto 2001, Décimo Cuarto Transitorio inc. a) |
| Incremento del 11% | x 1.11 para pensionados de 60 años o más, sin límite máximo | Decreto 2001, Décimo Cuarto Transitorio inc. b) (reformado DOF 05-01-2004); CT 78/2017 |
| Aguinaldo | Una mensualidad al año | LSS 1973 art. 167, último párrafo |
| Modalidad 40 | Últimas semanas antes de pensionarse. Inscripción nueva desde el 22-10-2026: salario entre el último registrado y ese más una UMA (medida temporal); anterior: hasta 25 UMA. Cuota 2% + CyV patronal + 1.125% + 2.375% + 1.425% | LSS 1997 arts. 218, 28, 168, 147, 25; ACDO.AS2.HCT.101026/302.P.DG (DOF 21-10-2026) |
| Conservación de derechos | Una cuarta parte de las semanas en días (redondeo del IMSS), mínimo doce meses en la ley y 364 días en la práctica del IMSS; al reingresar, 26 o 52 semanas nuevas según la interrupción. Si los 60 o 65 años se cumplieron dentro del plazo, se avisa sin afirmar la pérdida ni el derecho | LSS 1973 arts. 182, 183; procedimiento IMSS 9220-003-330 |
| Requisitos Ley 97 | 60 (cesantía, sin trabajo remunerado) o 65 (vejez); 750 semanas en 2021 y 25 más por año hasta 1,000 en 2031. Si el cumpleaños puede caer en dos años con requisitos distintos se muestran ambos resultados | LSS 1997 arts. 154, 162; decreto 2020 transitorio Cuarto |
| Aportaciones | Retiro 2%; CyV patronal por rango 2023-2030; trabajador 1.125%; cuota social hasta 4 UMA | LSS 1997 art. 168; decreto 2020 transitorios Segundo y Tercero |
| Pensión | Retiro programado (proyección) o pensión garantizada, la mayor | LSS 1997 arts. 157, 170 a 172, 194 |
| Pensión garantizada | Tabla del art. 170 por renglón de salario, edad y columna de semanas, actualizada con el INPC | LSS 1997 art. 170; decreto 2020 transitorio Cuarto |
| Fondo de Pensiones para el Bienestar | Aparte de la pensión y nunca sumado: hasta el menor entre el salario mensual de las últimas 52 semanas (x 30.4) y $17,885.85 (2026), menos la pensión. Sólo vejez, 65 años, primera cotización desde el 1-jul-1997 | Decreto DOF 30-04-2024, transitorio Segundo c); [IMSS](https://www.imss.gob.mx/pensiones/fondo-pensiones-bienestar) |
| Negativa de pensión | Retiro del saldo en una exhibición; atención médica con 750 semanas | LSS 1997 arts. 154, 162 |
| Vivienda | El saldo de vivienda no usado financia la pensión; la aportación patronal futura del 5% es opcional | Ley del INFONAVIT arts. 29 fr. II y 40 |

## Puntos debatibles, expuestos como opciones

| Punto | Por omisión | Alternativa | Por qué es debatible |
|---|---|---|---|
| Unidad del tope del art. 33 (`unit`) | **UMA**: la Segunda Sala de la SCJN resolvió en el amparo directo 1/2023 (19-04-2023, precedente obligatorio) que el tope de diez veces del art. 33 se cuantifica en UMA, siguiendo el AR 266/2022 | `minimum-wage`: texto literal del art. 33 | La desindexación de 2016 convirtió las referencias al salario mínimo en UMA. |
| Unidad del grupo de salario del art. 167 (`groupUnit`; por omisión, la de `unit`) | **UMA** [SUPUESTO]: interpretación de esta herramienta. El AD 1/2023 no menciona el art. 167 ni los grupos | `minimum-wage`: el artículo dice "Salario Mínimo General" | Con salarios mínimos el grupo baja y la cuantía básica sube. Con 60 años, 1,350 semanas, cónyuge y promedio de $850: $13,223.83 con UMA, $15,541.12 con salarios mínimos. Se muestran ambos. |
| Tope del salario promedio (`capTimes`) | **10 veces**: art. 33 LSS 1973; 2a./J. 85/2010, 2a./J. 164/2019 (10a.), 2a./J. 14/2021 (11a.) | `25`: criterio administrativo del IMSS (Consejo Técnico, boletín 064/2020) | La SCJN resolvió que el de 25 no se aplica a la Ley 73 (AD 1/2023, párrs. 173 a 176); el IMSS otorga con 25 y puede ajustar en juicio. Define si la Modalidad 40 por encima de 10 UMA sirve. Si el tope influye se muestran ambos importes. |
| Edad para la tabla de cesantía (`ageRounding`) | Años cumplidos | `six-month-rule`: el art. 171 de 1973 suma un año cuando la edad excede en seis meses | El procedimiento vigente del IMSS habla de años cumplidos; no se verificó si el párrafo de 1973 sigue aplicándose. Desde los seis meses se muestran ambos importes. |
| 11% sobre la pensión mínima (`elevenPercentOnMinimum`) | Se aplica: 1 salario mínimo x 1.11 = $10,636.54 al mes en 2026, la cifra que reporta la prensa; no se localizó un documento oficial del IMSS que la confirme [BRECHA DE DATO] | No se aplica: $9,582.47 (lectura literal del decreto de 2004: los incrementos a y b no se suman) | El decreto eleva las pensiones bajas a un salario mínimo (a) y multiplica las demás por 1.11 (b). Se muestran ambos importes. |
| Orden del límite del art. 169 y el porcentaje por edad del art. 171 | Primero el límite | Primero el porcentaje (se informa, no es opción) | La ley no dice el orden. Se muestran ambos importes si cambia la pensión. |
| Supuestos de la proyección AFORE | 3% de rendimiento real neto de comisiones, salario constante en términos reales, retiro programado hasta los 85 al 3% real, cuota social impresa | Cualquier valor | Son proyecciones, no ley. Se muestran como estimación, nunca como asesoría de inversión. |

Los criterios judiciales se citan por número y, cuando se verificó, por registro digital. Verifica su vigencia antes de citarlos en un escrito.

## Redondeo

1. Los salarios se redondean a centavos.
2. Semanas, porcentajes y "veces" son fracciones exactas; las "veces" se redondean a dos decimales sólo para elegir el renglón de una tabla.
3. Cada concepto se calcula exacto y se redondea **una vez**, alejándose del cero, a centavos.
4. Un porcentaje se aplica sobre el subtotal redondeado que aparece arriba (la asignación del cónyuge es el 15% de la pensión mostrada), así cada fórmula se rehace con los números visibles.
5. Subtotales y totales son sumas de conceptos redondeados, así que las tablas siempre cuadran (lo comprueba una prueba de propiedades).

## Valores oficiales

Verificados contra su publicación oficial el 2026-11-17 (el salario mínimo de 2027, el 2026-12-23). Viven en [`src/data/indicators.ts`](src/data/indicators.ts) con su fuente. La UMA 2027 se publica en enero y entra en vigor el 1 de febrero de 2027: mientras no se actualice la herramienta, las fechas posteriores usan la UMA y el factor INPC de 2026 con un aviso visible, por un año como máximo. Sin salario mínimo publicado (desde 2028) el cálculo se detiene con un error y pide el valor.

| Indicador | Valor | Vigencia | Fuente |
|---|---|---|---|
| UMA 2026 | $117.31 diarios | 2026-02-01 a 2027-01-31 | [INEGI](https://www.inegi.org.mx/temas/uma/), [DOF 09-01-2026](https://dof.gob.mx/nota_detalle.php?codigo=5778072&fecha=09/01/2026) |
| UMA 2016 a 2025 | $73.04, $75.49, $80.60, $84.49, $86.88, $89.62, $96.22, $103.74, $108.57, $113.14 | febrero a enero | [INEGI](https://www.inegi.org.mx/temas/uma/) |
| Salario mínimo general 2027 | $348.12 diarios (ZLFN $462.91) | 2027 | [CONASAMI, DOF 21-12-2026](https://sidof.segob.gob.mx/notas/5808309) |
| Salario mínimo general 2026 | $315.04 diarios (ZLFN $440.87) | 2026 | [CONASAMI, DOF 09-12-2025](https://dof.gob.mx/nota_detalle.php?codigo=5775534&fecha=09/12/2025) |
| Salario mínimo general 2016 a 2025 | $73.04, $80.04 ($88.36 desde el 1-dic-2017), $88.36, $102.68, $123.22, $141.70, $172.87, $207.44, $248.93, $278.80 | años calendario | Tablas de CONASAMI, ver [`docs/reglas.md`](docs/reglas.md) |
| INPC diciembre 2019 / diciembre 2025 | 105.934 / 143.042 | | [INEGI](https://www.inegi.org.mx/contenidos/saladeprensa/boletines/2026/inpc/inpc_2q2026_01.pdf) |
| Factor de actualización de la pensión garantizada | 143.042 / 105.934 = 1.350294 | 2026-02-01 a 2027-01-31 | derivado del INPC [ESTIMADO] |
| Límite del Fondo de Pensiones para el Bienestar | 2024: $16,777.68; 2025: $17,364.90; 2026: $17,885.85 al mes. 2027: no localizado [BRECHA DE DATO] | año calendario | [IMSS](https://www.imss.gob.mx/pensiones/fondo-pensiones-bienestar) |
| Ley del Seguro Social | texto vigente, última reforma DOF 15-01-2026 | | [Cámara de Diputados](https://www.diputados.gob.mx/LeyesBiblio/pdf/LSS.pdf) |

Todo importe está en pesos de la fecha del cálculo. Una pensión futura se estima en pesos constantes: el salario mínimo, la UMA y la pensión garantizada se mantienen en su valor real actual.

## Limitaciones

- **Sólo vejez y cesantía en edad avanzada.** No se modelan invalidez, riesgos de trabajo, viudez, orfandad ni ascendientes, ni la portabilidad con el ISSSTE (art. 170, tercer párrafo) ni regímenes especiales.
- **El promedio de 250 semanas es una entrada.** La herramienta no lee la constancia de semanas cotizadas ni aplica los topes por periodo de cada fecha; topa el promedio.
- **Sólo se captura la edad, no la fecha de nacimiento.** Las fechas en que se cumplen 60 o 65 años tienen un margen de un mes, o de un año si no capturas los meses. Se avisa cuando ese margen puede cambiar la conclusión.
- **Fuentes de la Ley 73:** la ley de 1973 está abrogada y la Cámara de Diputados no publica su texto final compilado. Los arts. 164, 168, 169 y 171 siguen el texto de 1973 y la reforma de 1990; no se localizaron cambios posteriores (ver [`docs/reglas.md`](docs/reglas.md), sección 22).
- **La Ley 97 es una proyección.** El retiro programado es una anualidad con tus supuestos, no las tablas de la CNSF del art. 194; la renta vitalicia requiere cotizaciones de aseguradoras y no se calcula. La cuota patronal de cada periodo de doce meses se pondera por los días de cada año calendario; cambia el 1 de enero.
- **Actualizaciones de la cuota social y de la pensión garantizada:** las actualizaciones trimestrales de la cuota social no se publican; la pensión garantizada usa un factor INPC derivado de índices oficiales (cargado para febrero de 2026 a enero de 2027).
- **Modalidad 40** revisa el salario permitido, que las semanas quepan antes del retiro y, con fecha de baja, el plazo de cinco años. Las 52 semanas en los últimos cinco años son nota, no validación. El límite de octubre de 2026 es temporal y la prensa reporta suspensiones en amparo, sin confirmar. En la Ley 97 no se proyecta su efecto (se avisa).
- **Fondo de Pensiones para el Bienestar:** es un máximo si se cumplen todos los requisitos del IMSS, que la herramienta no puede comprobar, y depende de la suficiencia del Fondo. El límite de 2027 no se localizó: se usa el de 2026 con aviso.
- **Aportación patronal a vivienda (5%):** no se suma salvo que lo pidas, y se proyecta con el rendimiento supuesto para la AFORE, no con el del INFONAVIT.
- **No incluye:** ISR de las pensiones, la subcuenta de retiro que se entrega con la Ley 73 (SAR 92 y retiro 97), la pensión anticipada del art. 158 ni el fin de las asignaciones cuando los hijos cumplen 16 o 25 años (la estimación es a la fecha de pensión).

## Desarrollo

```bash
npm install
npm run check        # tipos + lint + revisión de guiones largos + pruebas con cobertura + build
npm run test:watch
npm run example      # imprime el ejemplo del README desde el código
npm run readme:sync  # reescribe los bloques de ejemplo de ambos README
npm run build:web && npm run screenshots   # revisiones en navegador sin interfaz + capturas
```

- **Pruebas** ([`test/`](test)): 201 pruebas en 17 archivos, con 100% de cobertura de líneas de la biblioteca. Los archivos `fix-*.test.ts` fijan, con importes, las fallas que corrigió la auditoría del 2026-12-23. Incluyen siete ejemplos resueltos a mano con la aritmética en comentarios, revisiones de integridad de cada tabla transcrita (por ejemplo, el renglón de 65 años de la pensión garantizada es igual al de 60 recorrido dos columnas), casos límite (cada opción, ambos idiomas, fechas fuera de las tablas, entradas inválidas), pruebas de propiedades con [fast-check](https://fast-check.dev) (las tablas cuadran, se respeta la mínima, más semanas o pensionarse después nunca bajan la pensión, y una prueba que fija que la tabla del art. 167 de 1990 no es monótona en los cambios de grupo), la prueba de desfase del README y el estado de la URL. Los umbrales de cobertura se exigen en CI.
- **Revisiones en navegador** ([`scripts/screenshots.ts`](scripts/screenshots.ts)): sin errores de consola, sin desplazamiento horizontal a 390 px, todo control etiquetado, teclado en la casilla de Ley 73 y en los botones de zona, ligas compartidas que restauran el formulario y vista de impresión sin el formulario.
- **CI** ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)): tipos, lint, revisión de guiones largos, pruebas con cobertura y build en Node 22 y 24. [`pages.yml`](.github/workflows/pages.yml) publica la aplicación en GitHub Pages.

## Advertencia

**Estimación informativa. No constituye asesoría legal, financiera ni de inversión. Confirma con el IMSS, tu AFORE o un abogado.**

El monto definitivo lo fija el IMSS con tu historial certificado, y la proyección de la AFORE depende de mercados que nadie puede predecir. Esta herramienta no recomienda ninguna AFORE, fondo ni producto. No constituye opinión legal ni asesoría fiscal.

## Autor

**Benjamín Esponda García**, abogado mexicano en la Ciudad de México que construye herramientas legales con IA.

- Sitio: [pivotek.mx](https://pivotek.mx)
- Portafolio de IA: [github.com/BEG-lag/portafolio-ia](https://github.com/BEG-lag/portafolio-ia)
- Proyecto hermano: [finiquito-mx](https://github.com/BEG-lag/finiquito-mx), finiquito y liquidación conforme a la Ley Federal del Trabajo.
- Para abogados: [Con Criterio](https://concriterio.mx), caja de herramientas de IA para la práctica jurídica en México.

Desarrollado con apoyo de IA (Claude Code). Se agradecen issues y correcciones, sobre todo de interpretación legal.

Publicado bajo la [licencia MIT](LICENSE).
