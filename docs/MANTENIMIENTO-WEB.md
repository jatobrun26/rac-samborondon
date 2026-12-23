# Mantenimiento de la página (textos que no vienen del sheet)

Esto complementa a `SETUP.md`. Aquí están las cosas que se cambian en el código
de la página, no en las hojas del club.

## Preguntas frecuentes (FAQ)

Las preguntas **no** están en el sheet: viven en un solo archivo, `scripts/faq.py`,
en la lista `FAQ`. Cada entrada lleva la pregunta y la respuesta en español y en
inglés:

```python
("¿Pregunta en español?", "Respuesta en español.",
 "Question in English?",  "Answer in English."),
```

Para cambiar una respuesta o agregar una pregunta nueva:

1. Edita `scripts/faq.py` (agrega la entrada donde quieras que aparezca; el orden
   de la lista es el orden en la página).
2. Corre `python3 scripts/faq.py` desde la carpeta del proyecto.
3. Revisa con `git diff` y publica (`git add -A && git commit && git push`).

Reglas:
- **No edites a mano** lo que está entre `FAQ:START` y `FAQ:END` en `index.html` y
  `assets/i18n.js`: el script lo sobrescribe. Esas marcas no se borran.
- En las respuestas puedes poner enlaces: `<a href="#contacto">formulario</a>`.
  Usa comillas “curvas” o `\"` dentro de textos, no comillas simples sueltas.
- Si cambias estilos o scripts de la página, sube el número de versión
  (`?v=11` → `?v=12`) en `index.html` y `ecuador/index.html` para que los
  navegadores descarguen los archivos nuevos.

Datos que hoy aparecen en el FAQ y hay que actualizar si cambian: edad mínima de
socio (**20 años**), cuota (**20 dólares mensuales**), reuniones solo para socios.

## Formulario de contacto: nombre, cédula y edad

Cuando el motivo es **"Quiero ser parte del club"** o **"Quiero ser voluntario/a"**,
el formulario pide y exige:

- **Nombre completo** (siempre obligatorio, en cualquier motivo).
- **Cédula**: 10 números de una cédula ecuatoriana válida (se revisa el dígito
  verificador). Si no es válida muestra "La cédula no es válida…".
- **Edad**: entre **20 y 32 años**. Fuera de ese rango no se envía y muestra
  "Aún no tienes la edad mínima…" o "Superaste el límite de edad…".

Con los motivos "Alianza o patrocinio" y "Otro" esos dos campos no aparecen ni se
piden. Instagram sigue siendo opcional.

Dónde se cambia:
- **Los límites de edad:** `index.html`, busca `name="age"` y cambia `min` y `max`.
  El código del navegador lee esos valores. Además, el servidor tiene los mismos
  límites en `apps-script/Code.gs` (`AGE_MIN` y `AGE_MAX`): cámbialos también y
  vuelve a implementar el Apps Script (Implementar → Administrar implementaciones →
  nueva versión).
- **Los mensajes:** `assets/i18n.js`, claves `err.age_min`, `err.age_max`,
  `err.age_invalid` y `err.cedula` (español e inglés). `{min}` y `{max}` se
  reemplazan solos.
- **La lógica del navegador:** `assets/app.js`, funciones `ageError()` y `cedulaOk()`.
- **La validación del servidor:** `apps-script/Code.gs`, funciones `contact_()` y
  `cedulaOk_()`. Rechaza el mensaje si falta la cédula o la edad, o si no cumplen.
- **El FAQ:** si cambias el rango, actualiza la respuesta "¿Quién puede unirse?" en
  `scripts/faq.py` y corre `python3 scripts/faq.py`.

La cédula se guarda solo en la hoja **Aspirantes**, en la columna **Cédula** (ver
`SETUP.md`). No se guarda en la hoja de Mensajes ni va en el correo de aviso.
Cuenta como dato personal: limita quién puede ver esa hoja.

Una cédula extranjera o pasaporte no pasa la validación. Si el club necesita
aceptarlos, hay que flexibilizar `cedulaOk()` y `cedulaOk_()`.

Ten en cuenta:
- Cambiar el Apps Script exige crear una **nueva versión de la implementación**; si
  no, la web sigue hablando con la versión anterior.
- En la hoja de Aspirantes, la **Edad mayor de 40** se pinta de naranja y se usa
  para la etapa *Posible aliado* (ver `SETUP.md`). Con el límite de 32 del
  formulario, esas edades solo llegarán si alguien las escribe a mano en la hoja.

## Página interna de métricas (`/metricas/`)

Historia animada y tablero para socios y directiva. No está enlazada en el menú, lleva
`noindex` y pide una clave. El script solo entrega totales: nunca nombres, teléfonos,
cédulas ni correos de quienes escribieron.

**Configurar una sola vez**, en la hoja "Web · Rotaract Samborondón":
- Pestaña **Configuración**: filas `Clave de métricas`, `Meta de socios`, `Socios al inicio`,
  `Inicio del periodo` y `Fin del periodo` (fechas `dd/mm/aaaa`). La clave va solo en la
  hoja, nunca en el código; usa una larga (por ejemplo, cuatro palabras).
- Pestaña **Métricas**, con estas columnas: `Fecha de corte`, `Seguidores`, `Seguidores nuevos`,
  `Vistas`, `Vistas de no seguidores`, `Vistas por pauta`, `Gasto en pauta`.
- Pestaña **Métricas diarias**: `Fecha`, `Seguidores nuevos`.
- En Apps Script, publicar una **versión nueva de la misma implementación**.

**Cada mes:** añade una fila en **Métricas** (se usa la más reciente) y actualiza
**Métricas diarias** con los días del periodo que muestra esa fila (solo se usan los 30
que terminan en la fecha de corte). Las personas, el grupo
y los socios se leen solos de la Base; llena `Fecha de ingreso` de cada socio nuevo y
`Responsable de seguimiento`.

Pruebas: `node apps-script/test/metricas.test.js` y `node scripts/test/metricas-datos.test.js`.
Para ver la página sin clave: `/metricas/?demo` (cifras inventadas).
