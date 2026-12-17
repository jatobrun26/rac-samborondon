# Seguimiento de voluntarios y aspirantes · Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Aspirantes con Etapa/Contacto separados y fechas automáticas, pestaña Asistencia y pestaña Seguimiento (cifras, embudo, "A quién escribirle hoy") en la Base del club.

**Architecture:** Los datos viven en la Base (Google Sheets). `apps-script/Code.gs` (ligado a la hoja Web) escribe aspirantes y asistencias y, con dos activadores instalables, guarda fechas y copia asistencias de la web. Seguimiento es solo fórmulas sobre Aspirantes, Asistencia, Actividades y Socios. Los cambios de hoja se hacen con el conector de Google Sheets (`update_spreadsheet`, sintaxis de fórmulas en inglés).

**Tech Stack:** Google Apps Script (V8), Google Sheets, Node (solo para pruebas con hojas simuladas).

**Spec:** `docs/superpowers/specs/2026-12-17-seguimiento-voluntarios-design.md`

## Global Constraints

- Base: `1BCtoer8WI0_dlu2Em39qajubDY0WrLtI9XeL2yDC1Yw` (Aspirantes sheetId 5, Resumen 0, Actividades 1, Socios 2). Web: `1vShNAPLCpBmjQh412bGeFvU6xp9hg-ZT-QZN5cCfHOo`.
- Etapa: `Voluntario/a` · `Aspirante` · `Socio/a` · `No continuó`.
- Contacto: `Por contactar` · `Mensaje preliminar enviado` · `Respondió` · `Sin respuesta`.
- Parámetros por defecto: 7 días sin respuesta · 6 actividades sin participar · 30 días como aspirante.
- El script nunca cambia Etapa ni Contacto de una persona existente. Filas nuevas: Etapa `Voluntario/a`, Contacto `Por contactar`.
- Columnas se buscan por encabezado exacto. Encabezados de Aspirantes, en orden A–Q: `Fecha de contacto`, `Nombre`, `Edad`, `Teléfono`, `Instagram`, `Correo`, `Cómo nos conoció`, `Actividades inscritas (web)`, `Etapa`, `Contacto`, `En el grupo`, `Responsable de seguimiento`, `Proyecto presentado`, `Notas`, `Último cambio de contacto`, `Fecha como aspirante`, `Fecha como socio/a`.
- Asistencia, en orden A–D: `ID actividad`, `Nombre`, `Origen` (`Manual`/`Web`), `Fecha de registro`.
- Estilo: encabezados rosados como el resto de la Base (rgb 0.988, 0.847, 0.910); columnas automáticas con encabezado gris y nota "Se llena sola".
- Nada de esto se publica en la web.

## Review Focus

1. **Etapa o Contacto vacíos** (fila agregada a mano) → Seguimiento los trata como `Voluntario/a` / `Por contactar`. Test: Task 4, verificación con fila de prueba.
2. **Editar/pegar varias filas a la vez en Aspirantes** → todas reciben su fecha automática. Test: Task 2 `onBaseEdit multi-row`.
3. **Asistió = Sí marcado dos veces, o volver a "No" y otra vez "Sí"** → no duplica en Asistencia. Test: Task 2 `registration no duplicate`.
4. **Inscrito de la web que no está en Aspirantes** (p. ej. socio) → no se agrega a Asistencia, no falla. Test: Task 2 `registration unknown person`.
5. **Teléfonos con formatos distintos** (`0991234567`, `+593 99…`, `991234567`) → enlace `wa.me/593991234567`. Test: Task 4 verificación.

---

### Task 1: Aspirantes por encabezado exacto, Etapa/Contacto por defecto

**Files:**
- Modify: `apps-script/Code.gs` (bloque "Aspirantes: un solo registro por persona", `register_`, `contact_`, `backfillApplicants`)
- Create: `apps-script/test/harness.js` (carga `Code.gs` con hojas simuladas: `mkSheet(rows)` con `getDataRange().getValues()`, `appendRow`, `getLastRow`, `getRange(r,c[,nr,nc]).setValue/getValues/getValue`, `getName`, `getSheetId`)
- Create: `apps-script/test/aspirantes.test.js`

**Interfaces:**
- Produces: `const AP = {date:'Fecha de contacto', … , memberSince:'Fecha como socio/a'}` (17 claves, nombres exactos de Global Constraints); `const STAGE = {volunteer:'Voluntario/a', applicant:'Aspirante', member:'Socio/a', dropped:'No continuó'}`; `const CONTACT = {pending:'Por contactar', sent:'Mensaje preliminar enviado', replied:'Respondió', noReply:'Sin respuesta'}`; `headerIndex_(sheet, names) -> {key: colIndex0 | -1}`; `upsertApplicant_(base, p, when) -> {status:'new'|'updated'|'member', row}` (p sin `type`); `findApplicant_(base, {email, phone}) -> {row, name} | null`.
- Se eliminan `TYPE` y el ascenso automático; `TO_APPLICANTS` vuelve a ser `{join:true, volunteer:true}`.

- [ ] **Step 1: Write the failing tests** (`node apps-script/test/aspirantes.test.js`, assert de Node)
  - `new row defaults`: persona nueva → fila con Etapa `Voluntario/a`, Contacto `Por contactar`, `Cómo nos conoció` = `Página web`.
  - `existing keeps stage and contact`: fila con Etapa `Aspirante`, Contacto `Respondió` → tras upsert siguen iguales; nota agregada; ID sumado a `Actividades inscritas (web)`.
  - `exact headers`: con columnas `Último cambio de contacto` y `Fecha como aspirante` presentes, la fecha nueva cae en `Fecha de contacto` y nada se escribe en las columnas automáticas.
  - `findApplicant_ by phone`: `+593 99 123 4567` encuentra la fila con `0991234567`.
  - `member skipped`: correo en Socios → `{status:'member'}`.
- [ ] **Step 2: Run; expect FAIL** (`headerIndex_ is not defined`).
- [ ] **Step 3: Implement** los símbolos de Interfaces en `Code.gs`; `upsertApplicant_` usa `headerIndex_` y `findApplicant_`.
- [ ] **Step 4: Run; expect PASS.** También `node -e "new Function(require('fs').readFileSync('apps-script/Code.gs','utf8'))"`.
- [ ] **Step 5: Commit** `feat(apps-script): Etapa/Contacto en Aspirantes por encabezado exacto`.

### Task 2: Activadores `onBaseEdit` y `onRegistrationEdit`, backfill y `setup()`

**Files:**
- Modify: `apps-script/Code.gs` (nuevo bloque "Fechas automáticas y asistencia"; `setup()`; `backfillApplicants()`)
- Modify: `apps-script/test/aspirantes.test.js`

**Interfaces:**
- Consumes: `AP`, `STAGE`, `CONTACT`, `headerIndex_`, `findApplicant_` (Task 1).
- Produces: `onBaseEdit(e)`; `onRegistrationEdit(e)`; `addAttendance_(base, {activityId, name, origin, when}) -> 'added'|'exists'`; `BASE.attendance = 'Asistencia'`; `const AT = {activity:'ID actividad', name:'Nombre', origin:'Origen', date:'Fecha de registro'}`.

- [ ] **Step 1: Write the failing tests**
  - `onBaseEdit contact stamp`: edit en columna Contacto fila 3 → `Último cambio de contacto` fila 3 = hoy.
  - `onBaseEdit stage stamps once`: Etapa → `Aspirante` llena `Fecha como aspirante`; un segundo cambio a `Aspirante` no la sobrescribe; `Socio/a` llena `Fecha como socio/a`.
  - `onBaseEdit multi-row`: rango filas 2–4 de Contacto → las tres filas reciben fecha.
  - `onBaseEdit other sheet ignored`: edit en Actividades no escribe nada.
  - `registration attended`: Inscripciones col G (`Asistió`) = `Sí` → Asistencia gana fila `[ID, nombre de Aspirantes, 'Web', fecha]`.
  - `registration no duplicate`: mismo evento dos veces → una sola fila.
  - `registration unknown person`: correo/teléfono que no está en Aspirantes → nada, sin excepción.
- [ ] **Step 2: Run; expect FAIL.**
- [ ] **Step 3: Implement.** `onBaseEdit` sale si la hoja no es `Aspirantes` o si el rango no toca Etapa/Contacto; lee valores del rango editado fila por fila. `onRegistrationEdit` sale si la hoja no es `Inscripciones` o el rango no toca la columna `Asistió`; busca a la persona con `findApplicant_` (correo col E, teléfono col F). `setup()` instala ambos además de `onDonationEdit` (borra los previos del mismo nombre): `onBaseEdit` con `.forSpreadsheet(base_(config))`, `onRegistrationEdit` con `.forSpreadsheet(web)`. `backfillApplicants()` además recorre Inscripciones con `Asistió = Sí` y llama `addAttendance_`.
- [ ] **Step 4: Run; expect PASS** + chequeo de sintaxis.
- [ ] **Step 5: Commit** `feat(apps-script): fechas automáticas y asistencia desde la web`.

### Task 3: Migrar la Base (Aspirantes, Asistencia, Resumen)

**Files:** ninguno del repo; hoja Base vía conector. Leer `get_spreadsheet` justo antes (posiciones).

- [ ] **Step 1: Read** encabezados de Aspirantes A1:Z1 y Resumen A16:B21; confirmar estado actual (A–L: …, `Actividades donde participó (ID)`, `Tipo`, `Estado`, `Responsable de seguimiento`, `Notas`).
- [ ] **Step 2: One `update_spreadsheet` batch:**
  - Renombrar H1 → `Actividades inscritas (web)`, I1 → `Etapa`, J1 → `Contacto`.
  - `insertDimension` col índice 10 (En el grupo) y luego índice 12 (Proyecto presentado), `inheritFromBefore:true`; escribir encabezados.
  - Agregar O1:Q1 (`Último cambio de contacto`, `Fecha como aspirante`, `Fecha como socio/a`) con fondo gris y nota "Se llena sola"; P/Q/O y M con formato fecha `dd/mm/yyyy`.
  - Validaciones (filas 2–1000): I lista Etapa (strict); J lista Contacto (strict); K casilla (`BOOLEAN`); M fecha.
  - Borrar las 5 reglas condicionales de J agregadas hoy y crear: J `Por contactar` amarillo (1,0.949,0.749) · `Mensaje preliminar enviado` azul (0.808,0.886,0.976) · `Respondió` verde (0.82,0.937,0.82) · `Sin respuesta` gris; I `Aspirante` verde · `Socio/a` rosado negrita · `No continuó` gris.
  - Migrar valores filas 2–3: I `Voluntario/a`, J `Por contactar`.
  - `addSheet` `Asistencia` (después de Aspirantes), encabezados A–D rosados, fila 1 congelada; validaciones A ← `=Actividades!$A$2:$A` (strict), B ← `=Aspirantes!$B$2:$B` (advertencia), C lista `Manual,Web`.
  - Resumen B18 `=COUNTIF(Aspirantes!I2:I,"Aspirante")`, A19/B19 `Aspirantes que se hicieron socios` `=COUNTIF(Aspirantes!Q2:Q,"<>")`, B20 `=COUNTIF(Aspirantes!I2:I,"Voluntario/a")`; A18 `Aspirantes en proceso`, A20 `Voluntarios en seguimiento`.
- [ ] **Step 3: Verify** releyendo: encabezados A1:Q1 exactos a Global Constraints; validaciones I/J/K; filas 2–3 migradas; Resumen B17 = 13 (Socios activos) y B18–B20 numéricos sin `#ERROR`.

### Task 4: Pestaña Seguimiento

**Files:** hoja Base vía conector.

**Interfaces:** Consumes las columnas de Task 3 y `Asistencia`.

- [ ] **Step 1: `addSheet` `Seguimiento`** (primera pestaña tras Resumen). Bloques:
  - A1 título; A3:B5 parámetros (celdas amarillas): `Días sin respuesta` 7 · `Actividades sin participar` 6 · `Días como aspirante sin proyecto` 30.
  - A7:B13 cifras: Nos escribieron · …en los últimos 30 días · Voluntarios/as · En el grupo (K=TRUE y I≠No continuó) · Aspirantes · Socios activos (`=COUNTIF(Socios!F2:F,"Activo")`) · No continuaron. Etapa vacía cuenta como `Voluntario/a`.
  - D7:F14 embudo (paso · cantidad · % del total) con las 7 reglas de hechos del spec §3.
  - A17 "A quién escribirle hoy"; encabezados A18:E18 `Nombre · WhatsApp · Etapa · Motivo · Responsable`; A19 una sola fórmula `LET`/`MAP`/`FILTER`/`SORT` que por cada fila de Aspirantes con nombre calcula prioridad 1–5 y motivo según la tabla del spec (textos exactos: `Nuevo, sin contactar (N días)`, `Respondió: agregar al grupo`, `No responde hace N días`, `N actividades sin participar`, `N días como aspirante sin proyecto`), excluye `Socio/a`, `No continuó`, `Sin respuesta`, toma la prioridad menor, ordena por prioridad y días desc. Asistencias por persona = `COUNTIF(Asistencia!B:B, nombre)`; actividades desde llegada = `COUNTIFS(Actividades!I:I,"Realizada",Actividades!C:C,">="&fecha)`. WhatsApp = `HYPERLINK("https://wa.me/593"&últimos 9 dígitos, "Escribir")`. Si vacío: "Nadie pendiente hoy 🎉".
- [ ] **Step 2: Verify con datos reales:** las 2 filas actuales (Por contactar) aparecen con prioridad 1 y enlace `wa.me/593989509835` / `wa.me/593999482358`.
- [ ] **Step 3: Verify reglas con una fila temporal** al final de Aspirantes (`ZZ Prueba`, teléfono `0991234567`, Etapa vacía, Contacto `Respondió`, K sin marcar) → aparece "Respondió: agregar al grupo" con `wa.me/593991234567`; cambiar Etapa a `Aspirante` y P a hace 40 días → "40 días como aspirante sin proyecto". Borrar la fila de prueba y confirmar que desaparece.

### Task 5: Documentación, entrega y despliegue

**Files:** Modify `docs/SETUP.md` (sección "Aspirantes: un solo control por persona" → reescrita: Etapa, Contacto, En el grupo, Proyecto presentado, fechas automáticas, Asistencia, Seguimiento; paso "volver a correr `setup()`" y `backfillApplicants`).

- [ ] **Step 1: Escribir la sección** con la tabla de columnas y la tabla de motivos del spec.
- [ ] **Step 2: Run** `node apps-script/test/aspirantes.test.js` → PASS.
- [ ] **Step 3: Commit** `docs: seguimiento de voluntarios y aspirantes` (incluye spec y plan).
- [ ] **Step 4: Entregar a Jamil los pasos manuales:** pegar `Code.gs` → Implementar nueva versión → ejecutar `setup` (pide permiso nuevo sobre la Base) → ejecutar `backfillApplicants`; luego verificar juntos que Seguimiento muestra a los ~28 traídos.
