# Seguimiento de voluntarios y aspirantes · Diseño

Fecha: 2026-12-17 · Estado: borrador para aprobación

## Para qué

Jamil le escribe personalmente a cada persona que llega por la web (voluntarios,
inscritos a actividades, interesados en unirse) y la va llevando de voluntario a
aspirante y a socio. Hoy no hay forma rápida de saber **a quién escribirle hoy** ni
**dónde se queda la gente**. Se necesita:

1. Una lista diaria de a quién escribir, con el motivo.
2. Cifras: cuántos nos escriben, cuántos voluntarios, cuántos en el grupo,
   aspirantes y socios.
3. Saber en qué etapa se cae la gente (no responde el primer mensaje, voluntario que
   no va a actividades, aspirante que no presenta proyecto).

## Objetivos

- Un solo lugar por persona: la pestaña **Aspirantes** de la Base.
- Una pestaña **Seguimiento** que se arma sola con fórmulas: cifras arriba, embudo,
  y la lista "A quién escribirle hoy".
- Una pestaña **Asistencia** para anotar quién fue a cada actividad (Jamil la llena,
  porque mucha gente se suma por el grupo de WhatsApp y no se inscribe en la web).
- Las fechas que hacen falta para medir tiempos se guardan solas.

## No objetivos

- No es una app ni una página web (enfoque B, descartado por ahora; ver Enfoques).
- No envía mensajes ni automatiza WhatsApp.
- No gestiona la pestaña Socios (cuando alguien se hace socio, se agrega a Socios a mano, como hoy).

## Anti-objetivos (sería un fracaso aunque funcione)

- Que Jamil tenga que llenar fechas o contadores a mano.
- Que una persona aparezca dos veces.
- Que el script le cambie a alguien la Etapa o el Contacto que Jamil puso.
- Que se rompan el Resumen o la página web.

## Enfoques considerados

| | Enfoque | A favor | En contra |
|---|---|---|---|
| **A (elegido)** | Todo en la Base de Google Sheets: pestañas Asistencia y Seguimiento con fórmulas | Gratis, donde ya trabajan, la directiva lo ve con el mismo acceso, casi nada de código | En el celular es menos cómodo; estética limitada |
| B | Página privada (Apps Script con login de Google) con tarjetas y botones | Cómoda en el celular, más bonita | Mucho más código, hay que proteger datos personales, más mantenimiento |
| C | Página de Claude que lee las hojas | Rápida de hacer | Depende de Claude para cada consulta; el equipo no puede usarla solo |

Se eligió **A**. B se puede construir después sobre las mismas pestañas.

## Decisiones de Jamil

- **Todos entran como Voluntario/a**, también quien escribe "quiero ser parte del
  club". Jamil los pasa a Aspirante a mano.
- **Etapa y conversación van en columnas separadas** (propuesta aceptada).
- **La asistencia la llena Jamil** en la pestaña Asistencia.
- La lista debe avisar: nuevos sin contactar, quien no responde, voluntarios que
  llevan ~6 actividades sin participar, aspirantes con ~30 días sin proyecto.
- "6 actividades sin participar" = actividades *Realizadas* del club desde que la
  persona llegó, sin que aparezca en Asistencia.

## Diseño

### 1. Aspirantes (Base) · columnas

| Col | Encabezado | Quién la llena | Valores |
|---|---|---|---|
| A | Fecha de contacto | script | fecha de llegada |
| B | Nombre | script / Jamil | |
| C–F | Edad, Teléfono, Instagram, Correo | script / Jamil | igual que hoy |
| G | Cómo nos conoció | script / Jamil | igual que hoy |
| H | Actividades inscritas (web) | script | IDs separados por coma (antes "Actividades donde participó") |
| I | **Etapa** (antes "Tipo") | Jamil | Voluntario/a · Aspirante · Socio/a · No continuó |
| J | **Contacto** (antes "Estado") | Jamil | Por contactar · Mensaje preliminar enviado · Respondió · Sin respuesta |
| K | **En el grupo** (nueva) | Jamil | casilla |
| L | Responsable de seguimiento | Jamil | igual que hoy |
| M | **Proyecto presentado** (nueva) | Jamil | fecha |
| N | Notas | script / Jamil | igual que hoy |
| O | **Último cambio de contacto** (nueva, auto) | script | fecha |
| P | **Fecha como aspirante** (nueva, auto) | script | fecha |
| Q | **Fecha como socio/a** (nueva, auto) | script | fecha |

- O, P y Q tienen el encabezado gris y una nota "Se llena sola".
- Colores: Etapa y Contacto con formato condicional (amarillo = Por contactar,
  azul = Mensaje enviado, verde = Respondió, gris = Sin respuesta / No continuó,
  rosado = Socio/a).
- **Migración de valores actuales:** Tipo "Aspirante al club" → Etapa "Voluntario/a";
  Estado "Nuevo contacto" → Contacto "Por contactar". Los estados viejos que no
  existan en la nueva lista no están en uso (solo hay 2 filas, ambas "Nuevo contacto").
- Las columnas se insertan (no se mueven a mano) para que Sheets ajuste solo las
  fórmulas del Resumen.

### 2. Asistencia (Base, pestaña nueva)

| ID actividad | Nombre | Origen | Fecha de registro |
|---|---|---|---|
| desplegable de `Actividades!A2:A` | desplegable de `Aspirantes!B2:B` | Manual / Web | auto |

- Una fila por persona y actividad. Jamil elige ID y nombre de las listas.
- Si alguien fue pero no está en Aspirantes, primero se agrega a Aspirantes
  (la validación de Nombre es de advertencia, no bloquea).
- **Desde la web:** cuando en *Inscripciones* (hoja Web) se marca *Asistió = Sí*, el
  script agrega la fila a Asistencia con Origen "Web", usando el nombre que esa
  persona tiene en Aspirantes (buscado por correo/teléfono). No duplica si ya existe
  la misma actividad + nombre.
- Las reuniones del club pueden anotarse igual si están en Actividades con su ID.

### 3. Seguimiento (Base, pestaña nueva, solo fórmulas)

**Parámetros** (celdas amarillas editables): días sin respuesta = 7 · actividades
sin participar = 6 · días como aspirante sin proyecto = 30.

**Cifras:**
- Nos escribieron (total) y en los últimos 30 días
- Voluntarios/as (Etapa = Voluntario/a)
- En el grupo (casilla marcada, Etapa ≠ No continuó)
- Aspirantes
- Socios activos (de la pestaña Socios)
- No continuaron

**Embudo** (cuántos llegaron a cada paso, con % sobre el total; se calcula con
hechos, no con la Etapa actual, para que quien "No continuó" cuente hasta donde llegó):

1. Nos escribieron — todas las filas
2. Contactados — Contacto ≠ Por contactar
3. Respondieron — Contacto = Respondió, o tiene Fecha como aspirante
4. En el grupo — casilla marcada
5. Participaron en ≥1 actividad — aparece en Asistencia
6. Aspirantes — tiene Fecha como aspirante
7. Socios — tiene Fecha como socio/a

**A quién escribirle hoy** (una fila por persona, el motivo de mayor prioridad,
ordenado por prioridad y luego por días):

| Prioridad | Regla | Motivo que se muestra |
|---|---|---|
| 1 | Contacto = Por contactar | "Nuevo, sin contactar (N días)" |
| 2 | Contacto = Respondió y sin casilla En el grupo | "Respondió: agregar al grupo" |
| 3 | Contacto = Mensaje preliminar enviado y ≥ 7 días desde Último cambio de contacto | "No responde hace N días" |
| 4 | Etapa = Voluntario/a, 0 asistencias, ≥ 6 actividades Realizadas desde Fecha de contacto | "N actividades sin participar" |
| 5 | Etapa = Aspirante, ≥ 30 días desde Fecha como aspirante, sin Proyecto presentado | "N días como aspirante sin proyecto" |

- Excluidos: Etapa Socio/a o No continuó; Contacto = Sin respuesta.
- Filas que Jamil agrega a mano sin Etapa o sin Contacto cuentan como
  Voluntario/a y Por contactar (decisión del diseño).
- Asistencia se cruza por nombre exacto (viene de la lista desplegable). Dos
  personas con el mismo nombre se confundirían; se acepta por ser raro.
- Si no hay "Último cambio de contacto" (filas antiguas), se usa Fecha de contacto.
- Columnas: Nombre · WhatsApp (enlace `wa.me` armado del teléfono, Ecuador +593) ·
  Etapa · Motivo · Responsable.
- Resolver un pendiente = actualizar la fila en Aspirantes (cambiar Contacto, marcar
  grupo, etc.); desaparece solo de la lista.

### 4. Script (apps-script/Code.gs)

- `upsertApplicant_`: fila nueva → Etapa "Voluntario/a", Contacto "Por contactar".
  Persona existente → nunca cambia Etapa ni Contacto (se elimina el ascenso
  automático a "Aspirante al club" que se agregó hoy). Busca columnas por nombre
  exacto del encabezado (no por "empieza con"), porque ahora hay varias que empiezan
  igual ("Fecha …", "Contacto").
- **Nuevo activador `onBaseEdit`** (instalable, sobre la Base, lo crea `setup()`):
  - cambia Contacto → escribe hoy en *Último cambio de contacto*;
  - Etapa pasa a Aspirante → escribe hoy en *Fecha como aspirante* si está vacía;
  - Etapa pasa a Socio/a → escribe hoy en *Fecha como socio/a* si está vacía.
  - Soporta pegar/editar varias filas a la vez.
- **Nuevo activador `onRegistrationEdit`** (sobre la hoja Web): *Asistió = Sí* en
  Inscripciones → agrega a Asistencia (Origen Web).
- `backfillApplicants()`: además de lo actual, pasa a Asistencia las inscripciones con
  Asistió = Sí, y deja Etapa "Voluntario/a" a los nuevos.
- El correo de aviso no cambia (sigue diciendo si es nuevo o ya estaba).

### 5. Resumen (Base)

Se actualizan las filas que hoy cuentan aspirantes para usar Etapa/fechas:
"Aspirantes en proceso" (Etapa = Aspirante), "Aspirantes que se hicieron socios"
(tiene Fecha como socio/a), "Voluntarios en seguimiento" (Etapa = Voluntario/a). El
resto del Resumen no se toca.

### 6. Documentación

`docs/SETUP.md`: sección de Aspirantes reescrita (Etapa, Contacto, Asistencia,
Seguimiento, activadores) y pasos para correr `setup()` otra vez.

## Restricciones

- El script desplegado hoy escribe por posición de columna. Hasta que se pegue y
  despliegue el script nuevo, un mensaje "quiero ser parte del club" quedaría con las
  columnas corridas. **El cambio de hoja y el despliegue se hacen el mismo día**, y
  se corre `setup()` para instalar los activadores.
- Las fórmulas se escriben por la API en sintaxis inglesa (nombres en inglés, coma
  como separador); Sheets las muestra en el idioma de cada usuario.
- Nada de esto se publica en la web.

## Lo que queda a criterio del constructor

- Formato visual exacto de Seguimiento (siguiendo el estilo rosado de encabezados de la Base).
- Técnica de fórmula (LET/MAP/FILTER/SORT) mientras sea legible y se actualice sola.
- Normalización del teléfono para `wa.me` (quitar 0 inicial, anteponer 593).
