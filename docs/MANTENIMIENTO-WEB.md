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
  (`?v=9` → `?v=10`) en `index.html` y `ecuador/index.html` para que los
  navegadores descarguen los archivos nuevos.

Datos que hoy aparecen en el FAQ y hay que actualizar si cambian: edad mínima de
socio (**20 años**), cuota (**20 dólares mensuales**), reuniones solo para socios.

## Edad en el formulario de contacto

Hoy el campo **Edad** del formulario acepta de **15 a 99** y es opcional. Está en
`index.html`, busca `name="age"`:

```html
<input name="age" type="number" inputmode="numeric" min="15" max="99">
```

Si el club decide limitarlo a socios potenciales, el rango debe ser **20 a 32**:

```html
<input name="age" type="number" inputmode="numeric" min="20" max="32">
```

Antes de hacerlo, ten en cuenta:
- Es solo una validación del navegador. No hay validación de edad en
  `apps-script/Code.gs`, que guarda el valor tal cual llega.
- Ese formulario también lo usan quienes quieren ser **voluntarios** o proponer una
  **alianza**, y ellos pueden estar fuera de 20–32. Con ese rango el navegador
  no los dejaría enviar el mensaje si escriben su edad. Opciones: dejar el campo
  vacío (es opcional) o mostrar el campo solo cuando el motivo sea "Quiero ser
  parte del club".
- En la hoja de Aspirantes, la **Edad mayor de 40** se pinta de naranja y se usa
  para la etapa *Posible aliado* (ver `SETUP.md`). Eso no cambia con el formulario.
- Si lo cambias, actualiza también la respuesta del FAQ "¿Quién puede unirse?" en
  `scripts/faq.py` (hoy dice solo "edad mínima de 20 años"; habría que añadir
  el máximo de 32) y vuelve a correr el script.
