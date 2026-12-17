# Conectar la página web con las hojas del club

Hay dos hojas:

| Hoja | Qué tiene |
|---|---|
| **Base del club · Rotaract Samborondón** | Los datos del club: Actividades, Socios, Aliados, Donaciones, Aspirantes, Resumen. |
| **Web · Rotaract Samborondón** | Todo lo de la página: Actividades web, Inscripciones, Donaciones, Mensajes, Configuración, y copias de solo lectura de la Base. |

Flujo:

- **Base → Web:** actividades, directiva (Socios: nombre y cargo) y aliados.
- **Web → Base:** aspirantes (inscripciones y mensajes de voluntarios o para unirse) y
  donaciones ya validadas (desde Donaciones).

Un script de Google (gratis) hace de puente entre la página y las hojas. Se
configura **una sola vez** y toma unos 10 minutos.

> Hazlo con la cuenta **dueña de las dos hojas**. Lo ideal es
> samborondon.rtc4400@gmail.com, así nada depende de una cuenta personal. Si las
> hojas son de otra cuenta, primero transfiérele la propiedad de **ambas**
> (Compartir → cambiar a "Propietario").

## 1. Pegar el script

1. Abre la hoja **Web · Rotaract Samborondón** → menú **Extensiones → Apps Script**.
2. Borra lo que haya en `Código.gs` y pega todo el contenido de
   [`apps-script/Code.gs`](../apps-script/Code.gs).
3. Arriba a la izquierda ponle de nombre **Web Rotaract** y guarda (💾).
4. En **Configuración del proyecto** (⚙️), cambia la zona horaria a
   **(GMT-05:00) Guayaquil**.

## 2. Dar permisos, crear la carpeta y el activador

1. En la barra de arriba elige la función **`setup`** y pulsa **Ejecutar**.
2. Google pedirá permisos: **Revisar permisos → tu cuenta → Configuración avanzada →
   Ir a Web Rotaract (no seguro) → Permitir**.
   (Dice "no seguro" solo porque el script es del club y no está publicado en Google.)
3. `setup` hace tres cosas:
   - Crea la carpeta privada **"Comprobantes de donaciones (web)"** en tu Drive
     y guarda su ID en *Configuración*.
   - Instala tres activadores: donaciones **Validadas** → Base; **Asistió = Sí** en
     Inscripciones → *Asistencia* de la Base; y las fechas automáticas de *Aspirantes*.
   - Muestra en el registro los datos que verá la web (para revisar).
4. Si ya lo habías corrido antes, **córrelo otra vez** cada vez que el código traiga
   activadores nuevos. Reemplaza los anteriores, no los duplica.

## 3. Publicar como aplicación web

1. **Implementar → Nueva implementación**.
2. Tipo (⚙️): **Aplicación web**.
3. *Ejecutar como*: **Yo**. *Quién tiene acceso*: **Cualquier usuario**.
4. **Implementar** y copia la **URL de la aplicación web** (termina en `/exec`).

> Si luego cambias el código: **Implementar → Gestionar implementaciones → ✏️ →
> Versión: Nueva versión → Implementar**. Así la URL no cambia.

## 4. Poner la URL en la página

Abre [`assets/config.js`](../assets/config.js) y pega la URL:

```js
apiUrl: 'https://script.google.com/macros/s/XXXXXXXX/exec',
```

Guarda, haz commit y push a `main`. GitHub Pages publica solo en 1–2 minutos en
https://rotaractsamborondon.org (dominio propio, comprado en Cloudflare; el archivo `CNAME`
de la raíz le dice a GitHub cuál es. Los registros DNS deben estar en "DNS only", nube gris).

Mientras `apiUrl` esté vacío, la página muestra datos de ejemplo y los formularios
no envían nada (sirve para probar el diseño).

## 5. Completar *Configuración* (hoja Web)

| Dato | Qué poner |
|---|---|
| Banco, Tipo de cuenta, Número, Titular, Cédula/RUC | Los datos de la cuenta donde reciben donaciones. Si se dejan vacíos, la web dice "escríbenos y te enviamos los datos". |
| Correo para avisos | Quién recibe un correo por cada inscripción, donación o mensaje. Varios: separados por coma. |
| Fin de inscripciones (horas antes) | `0` = se puede inscribir hasta la hora de inicio. `24` = se cierra un día antes. |
| ID de la Base del club | Ya está puesto. Solo cámbialo si un día usan otra Base. |

---

# Uso diario

## Actividades

Las actividades se crean y se editan **en la Base** (pestaña *Actividades*), como
siempre. La web las toma de ahí: título, fecha, hora, lugar, tipo, aliados,
estado y "Resumen para la web".

En la hoja **Web**, pestaña **Actividades web**, se ponen solo los extras de la
página (elige el ID en la lista desplegable; nombre, fecha y estado se llenan
solos):

| Columna | Para qué |
|---|---|
| **Mostrar en la web** | `No` para ocultarla (por ejemplo, la cena del club). |
| **Cupos** | Máximo de inscritos. Vacío = sin límite. Al llenarse, la web dice "Cupos agotados". |
| **Inscritos** | Se calcula solo. |
| **Acepta donaciones** | `Sí` para mostrar "Donar a esta causa" y que aparezca en el formulario. |
| **Actividad (inglés)** / **Resumen para la web (inglés)** | Versión en inglés. Si está vacío, se muestra el español. |
| **Imagen** | Opcional. Un enlace `https://` a una imagen pública. |

Una actividad de la Base que **no** esté en *Actividades web* igual sale en la
página, sin cupos ni donaciones.

Reglas de la página:

- **Próximas actividades:** Estado distinto de *Realizada* o *Cancelada*, con fecha
  de hoy en adelante (o Estado *En curso*).
- Si el Estado no es *Confirmada* ni *En curso*, se muestra **"Fecha por confirmar"**.
- Las inscripciones se abren solo para actividades con fecha futura.
- **Lo que hemos hecho:** las 6 *Realizadas* más recientes que tengan
  "Resumen para la web".
- **Cifras:** suma de Voluntarios, Beneficiarios y Horas de las *Realizadas*. Las
  que estén en 0 no se muestran.
- **Directiva:** de *Socios* en la Base (Nombre + Cargo), sin *Socio/a* ni
  *Inactivos*. Correos y teléfonos nunca se publican.
- **Aliados:** de *Aliados* en la Base (Nombre, Tipo, Instagram).

La página se actualiza ~1 minuto después de editar las hojas.

## Validar una donación

1. Llega un correo "Nueva donación por validar" con el enlace al comprobante.
2. En la hoja **Web**, pestaña **Donaciones**, revisa el comprobante contra el banco.
3. Cambia **Estado** a **Validada**. Se copia sola a **Donaciones de la Base**
   (Tipo *Dinero*, Donante *Persona*) y se marca *Pasada a la Base = Sí*. Así el
   Resumen de la Base solo cuenta lo validado.
4. Si no corresponde, pon **Rechazada** (no pasa a la Base).

## Mensajes y aspirantes

- Todos los mensajes llegan a **Mensajes** (hoja Web) y por correo; puedes
  responder directo, el correo trae a la persona en "Responder a".
- Si eligen **"Quiero ser parte del club"** o **"Quiero ser voluntario/a"**, pasan
  solos a **Aspirantes** (ver abajo). La columna *Pasado a Aspirantes* de Mensajes
  lo confirma.

## Inscripciones

Llegan a **Inscripciones** (hoja Web). Después de la actividad pueden marcar
**Asistió**. Un mismo correo no puede inscribirse dos veces en la misma actividad.
Cada inscripción también pasa a **Aspirantes**, y si marcas **Asistió = Sí** la
persona se anota sola en **Asistencia** (Origen *Web*).

## Aspirantes: un solo control por persona

**Aspirantes** (en la Base) es la lista única de gente a la que hay que escribir y
darle seguimiento. Llegan solos ahí quienes se inscriben en una actividad y quienes
escriben como **voluntario/a** o para **ser parte del club**. Todos entran como
**Voluntario/a** y **Por contactar**.

Cada persona aparece **una sola vez**. Se reconoce por el **correo** o por el
**teléfono** (los últimos 9 dígitos, así `0991234567` y `+593 99 123 4567` son la
misma persona). Si ya estaba, no se crea otra fila: se suma la actividad, se llenan
los datos que faltaban y se agrega una nota con fecha. **El script nunca cambia la
Etapa, el Contacto ni el Responsable**: eso lo llevas tú. Los socios (correo en
*Socios*) no se agregan.

| Columna | Quién la llena | Para qué |
|---|---|---|
| **Etapa** | tú | *Voluntario/a* → *Aspirante* → *Socio/a*, o *No continuó*. *Posible aliado*: mayor de 40, no sigue el proceso pero puede ayudar como aliado por su experiencia. La **Edad** mayor de 40 se pinta de naranja. |
| **Cédula** | script | La cédula que escribe la persona en el formulario de contacto (solo si quiere unirse o ser voluntaria). Está justo después de *Nombre*. El script la busca por el nombre exacto **Cédula**: no le cambies el nombre ni la borres, o la cédula dejará de guardarse. Si la recreas, insértala en medio de la tabla (no al final, después de las columnas calculadas). Se guarda como texto para no perder el cero inicial. |
| **Contacto** | tú | *Por contactar* → *Mensaje preliminar enviado* → *Respondió*, o *Sin respuesta* (te rendiste; sale de la lista). |
| **En el grupo** | tú | Casilla: ya está en el grupo de WhatsApp. |
| **Presentó proyecto** | tú | Casilla: el aspirante ya presentó su proyecto. |
| **Fecha de ejecución del proyecto** | tú | Fecha en que se ejecutó el proyecto (vacía = aún no). |
| Actividades inscritas (web) | script | IDs de las actividades en que se inscribió por la web. |
| Último cambio de contacto | **sola** | Se pone la fecha cada vez que cambias *Contacto*. |
| Fecha como aspirante / como socio/a | **sola** | Se pone la fecha la primera vez que la Etapa pasa a *Aspirante* / *Socio/a*. |
| Actividades asistidas | **sola** | Cuántas veces aparece en *Asistencia* (0 = nunca fue). |
| Última actividad / Fecha última actividad | **sola** | La actividad más reciente a la que asistió, según la fecha en *Actividades*. |

Las columnas grises se llenan solas: no las edites (las tres últimas son fórmulas;
si escribes en ellas se rompen). Si agregas a alguien a mano y
dejas Etapa o Contacto vacíos, cuenta como *Voluntario/a* y *Por contactar*.

## Asistencia

Una fila por persona y actividad. Después de cada actividad, elige el **ID** y el
**Nombre** de las listas (el nombre sale de Aspirantes; si alguien no está, agrégalo
primero a Aspirantes). Los que marcaste *Asistió = Sí* en Inscripciones ya aparecen
solos. Para que una actividad cuente, debe estar en *Actividades* con fecha y, una
vez hecha, con Estado *Realizada*.

## Seguimiento

Pestaña que se calcula sola. No se escribe nada en ella, salvo las celdas amarillas.

- **Cifras:** nos escribieron (total y últimos 30 días), voluntarios, en el grupo,
  aspirantes, socios activos, no continuaron y posibles aliados.
- **Embudo:** cuántos llegaron a cada paso (les escribimos, respondieron, en el grupo,
  fueron a una actividad, aspirantes, socios) y qué % del total. Cuenta hasta dónde
  llegó cada uno, aunque después haya pasado a *No continuó*.
- **A quién escribirle hoy:** una fila por persona con el botón *Escribir* (abre
  WhatsApp) y el motivo más urgente:

| Orden | Motivo | Cuándo aparece |
|---|---|---|
| 1 | Nuevo, sin contactar (N días) | Contacto = *Por contactar* |
| 2 | Respondió: agregar al grupo | Contacto = *Respondió* y sin casilla *En el grupo* |
| 3 | No responde hace N días | *Mensaje preliminar enviado* hace 7 días o más |
| 4 | N actividades sin participar | Voluntario/a sin asistencias y 6 o más actividades *Realizadas* desde que llegó |
| 5 | N días como aspirante sin proyecto | Aspirante hace 30 días o más y sin marcar *Presentó proyecto* |

Los 7, 6 y 30 son las celdas amarillas: cámbialos cuando quieras. Para sacar a
alguien de la lista, actualiza su fila en Aspirantes (cambia Contacto, marca el
grupo, etc.). No aparecen *Socio/a*, *No continuó*, *Posible aliado* ni *Sin respuesta*.

#### El botón *Escribir*

- **Motivo 1 (nuevo):** abre una página del club que cambia su *Contacto* a
  *Mensaje preliminar enviado* (con la fecha) y luego abre WhatsApp con el mensaje de
  bienvenida ya escrito. Si el navegador no salta solo, toca **Abrir WhatsApp**.
- **Motivo 3 (no responde):** igual, pero no cambia *Contacto*: solo reinicia la
  cuenta de días, porque le volviste a escribir.
- **Otros motivos:** abren WhatsApp directo, sin cambiar nada.
- **Mensaje de bienvenida:** celda amarilla grande arriba a la derecha. `{nombre}` se
  reemplaza por nombre y apellido (con 4 palabras usa la 1.ª y la 3.ª).
- **Clave de los enlaces (H4):** la página solo cambia algo si el enlace trae esta
  clave. Si se filtra, pon otra cualquiera en H4: los botones se actualizan solos.
- Nunca baja un *Contacto* que ya avanzó (si ya dice *Respondió*, no lo toca). Si
  abriste el enlace pero no enviaste, regrésalo a *Por contactar* a mano.
- **En el correo de aviso** (inscripción o mensaje de voluntario/a) llega el mismo
  botón verde **Escribir por WhatsApp**. Si la persona es nueva, hace lo mismo que el
  motivo 1; si ya estaba en Aspirantes, solo abre el chat sin cambiar nada. No sale si
  no dejó un celular válido o si es socio/a.
- Usa la URL de la aplicación web que está dentro de la fórmula de A19 y en
  `WEBAPP_URL` de `Code.gs`. Si algún día
  cambia esa URL, hay que cambiarla también ahí.

### Pasar a quienes llegaron antes (una sola vez)

En el editor de Apps Script elige **`backfillApplicants`** y pulsa **Ejecutar**.
Pasa a Aspirantes a todos los de *Inscripciones* y a los voluntarios o interesados de
*Mensajes*, y anota en Asistencia a los que tienen *Asistió = Sí*. No duplica a nadie
y, si se corre dos veces, tampoco repite notas.

---

# Qué no se publica nunca

Responsable, Notas, Recaudado, Enlace a fotos, y correos o teléfonos de socios,
aspirantes, donantes o inscritos. El script solo envía a la página los campos
públicos.
