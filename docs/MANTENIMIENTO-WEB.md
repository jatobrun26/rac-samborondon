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

## Edad en el formulario de contacto

El campo **Edad** del formulario de contacto es opcional, pero si se llena debe estar
entre **20 y 32 años**. Si no, el formulario no se envía y muestra un mensaje
("eres menor de la edad mínima" o "superaste el límite de edad").

Dónde se cambia:
- **Los límites:** `index.html`, busca `name="age"` y cambia `min` y `max`.
  El código lee esos dos valores, no hay que tocar nada más para el rango.
  ```html
  <input name="age" type="number" inputmode="numeric" min="20" max="32">
  ```
- **Los mensajes:** `assets/i18n.js`, claves `err.age_min`, `err.age_max` y
  `err.age_invalid` (español e inglés). `{min}` y `{max}` se reemplazan solos.
- **La lógica:** `assets/app.js`, función `ageError()`.
- **El FAQ:** si cambias el rango, actualiza la respuesta "¿Quién puede unirse?" en
  `scripts/faq.py` y corre `python3 scripts/faq.py`.

Ten en cuenta:
- La validación es solo del navegador. `apps-script/Code.gs` no la comprueba y
  guarda la edad tal cual llega.
- El mismo formulario lo usan también quienes quieren ser voluntarios o proponer
  una alianza. Si su edad está fuera de 20–32, deben dejar el campo vacío para poder
  escribir. Si prefieres que el campo solo aparezca cuando el motivo sea
  "Quiero ser parte del club", hay que ocultarlo según el motivo elegido.
- En la hoja de Aspirantes, la **Edad mayor de 40** se pinta de naranja y se usa
  para la etapa *Posible aliado* (ver `SETUP.md`). Eso no depende del formulario.
