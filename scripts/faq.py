#!/usr/bin/env python3
"""Preguntas frecuentes del sitio: ÚNICO lugar donde se editan.

Para cambiar una respuesta o agregar preguntas:
  1. Edita la lista FAQ de abajo (español e inglés juntos).
  2. Ejecuta:  python3 scripts/faq.py
  3. Revisa con `git diff` y publica (git push).

El script reescribe, entre las marcas FAQ:START / FAQ:END:
  - index.html      (HTML estático en español, el que lee Google)
  - assets/i18n.js  (textos ES y EN para el cambio de idioma)

En las respuestas se permiten enlaces <a href="..."> (por ejemplo a #contacto).
"""
import re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

HEAD = {
    "es": {"nav": "Preguntas", "eyebrow": "Preguntas frecuentes", "title": "Resolvemos tus dudas",
           "lede": "Lo que más nos preguntan sobre el club, las actividades y las donaciones."},
    "en": {"nav": "FAQ", "eyebrow": "FAQ", "title": "Your questions, answered",
           "lede": "What people ask us most about the club, our activities and donations."},
}

# (pregunta ES, respuesta ES, pregunta EN, respuesta EN)
FAQ = [
 ("¿Qué es Rotaract?",
  "Rotaract es el programa de Rotary International para jóvenes que quieren servir a su comunidad, hacer amistades y desarrollarse profesionalmente. Somos un club de jóvenes de Samborondón que trabaja desde 2019 en proyectos de educación, salud, comunidad y medio ambiente.",
  "What is Rotaract?",
  "Rotaract is Rotary International’s program for young people who want to serve their community, make friends and grow professionally. We are a club of young people from Samborondón that has worked since 2019 on education, health, community and environment projects."),
 ("¿Cuál es la diferencia entre Rotary, Rotaract e Interact?",
  "Son tres programas de la misma familia. Rotary es para adultos, Rotaract para jóvenes adultos e Interact para adolescentes. Nuestro club forma parte de Rotary International, Distrito 4400, y trabaja junto a clubes de los tres programas.",
  "What is the difference between Rotary, Rotaract and Interact?",
  "They are three programs of the same family. Rotary is for adults, Rotaract for young adults and Interact for teenagers. Our club is part of Rotary International, District 4400, and works alongside clubs from all three programs."),
 ("¿Quién puede unirse al club?",
  "Para ser socio de nuestro club la edad es de 20 a 32 años, y se necesitan ganas de servir y aprender. Si estás fuera de ese rango, puedes participar como voluntario/a en nuestras actividades abiertas. Si tienes dudas sobre tu caso, escríbenos y te orientamos.",
  "Who can join the club?",
  "To become a member of our club the age range is 20 to 32, plus a desire to serve and learn. If you are outside that range, you can take part as a volunteer in our open activities. If you are unsure about your case, write to us and we will guide you."),
 ("¿Cómo puedo unirme?",
  "La forma más fácil es venir a una de nuestras actividades abiertas y conocernos. También puedes escribirnos desde el <a href=\"#contacto\">formulario de contacto</a>, eligiendo “Quiero ser parte del club”, o por Instagram en @rotaract_samborondon.",
  "How can I join?",
  "The easiest way is to come to one of our open activities and meet us. You can also write to us through the <a href=\"#contacto\">contact form</a>, choosing “I want to be part of the club”, or on Instagram at @rotaract_samborondon."),
 ("¿Tiene costo ser socio?",
  "Sí. La cuota de socio es de 20 dólares mensuales. Participar como voluntario en nuestras actividades abiertas no requiere ser socio.",
  "Is there a membership fee?",
  "Yes. The membership fee is 20 US dollars per month. Volunteering at our open activities does not require being a member."),
 ("¿Cuándo y dónde son las reuniones?",
  "Las reuniones son solo para socios. Los horarios se definen según la disponibilidad del grupo y la época del año, y pueden cambiar, por eso los comunicamos directamente a los socios. Si quieres conocernos antes, ven a una de nuestras <a href=\"#actividades\">actividades abiertas</a>.",
  "When and where are the meetings?",
  "Meetings are for members only. Times are set according to the group’s availability and the time of year, and they can change, so we share them directly with members. If you want to meet us first, come to one of our <a href=\"#actividades\">open activities</a>."),
 ("¿Puedo ser voluntario sin ser socio del club?",
  "Sí. Nuestras actividades están abiertas a la comunidad. Revisa las <a href=\"#actividades\">próximas actividades</a>, aparta tu cupo y te contactamos con los detalles.",
  "Can I volunteer without being a member?",
  "Yes. Our activities are open to the community. Check the <a href=\"#actividades\">upcoming activities</a>, reserve your spot and we will contact you with the details."),
 ("¿Cómo me inscribo a una actividad?",
  "Elige la actividad en la sección <a href=\"#actividades\">Próximas actividades</a>, toca el botón de inscripción y llena el formulario. Si quedan cupos, tu lugar queda apartado y te escribimos con los detalles.",
  "How do I sign up for an activity?",
  "Pick an activity in the <a href=\"#actividades\">Upcoming activities</a> section, tap the sign-up button and fill in the form. If spots are left, yours is reserved and we write to you with the details."),
 ("¿Qué tipo de proyectos realizan?",
  "Hacemos jornadas de voluntariado, campañas y eventos en cuatro áreas: educación, salud, comunidad y medio ambiente. Por ejemplo, entregamos kits escolares, celebramos la Navidad con niños de escuelas y compartimos colada morada con la comunidad. Mira más en <a href=\"#impacto\">Impacto</a>.",
  "What kind of projects do you run?",
  "We hold volunteering days, campaigns and events in four areas: education, health, community and environment. For example, we handed out school kits, celebrated Christmas with schoolchildren and shared colada morada with the community. See more in <a href=\"#impacto\">Impact</a>."),
 ("¿Cómo puedo donar y a dónde va mi aporte?",
  "Haces una transferencia a la cuenta del club y subes el comprobante en la sección <a href=\"#dona\">Dona</a>. La directiva lo revisa y te confirma por correo. Puedes elegir una actividad específica o hacer una donación general al club.",
  "How can I donate and where does my contribution go?",
  "You make a bank transfer to the club’s account and upload the receipt in the <a href=\"#dona\">Donate</a> section. The board reviews it and confirms by email. You can pick a specific activity or make a general donation to the club."),
 ("¿Cómo propongo una alianza o patrocinio?",
  "Escríbenos desde el <a href=\"#contacto\">formulario de contacto</a> eligiendo “Alianza o patrocinio”, o al correo samborondon.rtc4400@gmail.com. Trabajamos con fundaciones, empresas, escuelas y otros clubes Rotary, Rotaract e Interact.",
  "How do I propose a partnership or sponsorship?",
  "Write to us through the <a href=\"#contacto\">contact form</a>, choosing “Partnership or sponsorship”, or at samborondon.rtc4400@gmail.com. We work with foundations, companies, schools and other Rotary, Rotaract and Interact clubs."),
 ("¿Soy de otro país, puedo colaborar con el club?",
  "Claro. Trabajamos con clubes Rotaract de otros países. Conoce más de nuestro país en <a href=\"ecuador/\">Conoce Ecuador</a> y escríbenos para proponer un proyecto en conjunto.",
  "I’m from another country, can I collaborate with the club?",
  "Of course. We work with Rotaract clubs from other countries. Learn more about our country in <a href=\"ecuador/\">Discover Ecuador</a> and write to us to propose a joint project."),
]

def js(s):
    return s.replace("\\", "\\\\").replace("'", "\\'")

def i18n_block(lang):
    h = HEAD[lang]
    out = [f"    'nav.faq': '{js(h['nav'])}',", f"    'faq.eyebrow': '{js(h['eyebrow'])}',",
           f"    'faq.title': '{js(h['title'])}',", f"    'faq.lede': '{js(h['lede'])}',"]
    for i, (qe, ae, qn, an) in enumerate(FAQ, 1):
        q, a = (qe, ae) if lang == "es" else (qn, an)
        out += [f"    'faq.q{i}': '{js(q)}',", f"    'faq.a{i}': '{js(a)}',"]
    return "\n".join(out)

def html_block():
    h = HEAD["es"]
    items = "\n".join(
        f'        <details class="faq-item reveal" style="--i:{i % 4}">\n'
        f'          <summary data-i18n="faq.q{i}">{q}</summary>\n'
        f'          <p data-i18n-html="faq.a{i}">{a}</p>\n'
        f'        </details>' for i, (q, a, _, _) in enumerate(FAQ, 1))
    return (f'  <section id="faq" class="tinted">\n    <div class="wrap">\n      <div class="head">\n'
            f'        <p class="eyebrow" data-i18n="faq.eyebrow">{h["eyebrow"]}</p>\n'
            f'        <h2 data-i18n="faq.title">{h["title"]}</h2>\n'
            f'        <p class="lede" data-i18n="faq.lede">{h["lede"]}</p>\n      </div>\n'
            f'      <div class="faq">\n{items}\n      </div>\n    </div>\n  </section>')

def replace(text, start, end, body, nth=0):
    pat = re.compile(re.escape(start) + r".*?" + re.escape(end), re.S)
    ms = list(pat.finditer(text))
    if len(ms) <= nth:
        sys.exit(f"No encontré la marca {start!r} (#{nth})")
    m = ms[nth]
    return text[:m.start()] + start + "\n" + body + "\n" + end_indent(end) + text[m.end():]

def end_indent(end):
    return end

def main():
    p = ROOT / "assets/i18n.js"; s = p.read_text()
    s = replace(s, "    // FAQ:START", "    // FAQ:END", i18n_block("es"), 0)
    s = replace(s, "    // FAQ:START", "    // FAQ:END", i18n_block("en"), 1)
    p.write_text(s)
    p = ROOT / "index.html"; h = p.read_text()
    h = replace(h, "  <!-- FAQ:START -->", "  <!-- FAQ:END -->", html_block())
    p.write_text(h)
    print(f"Listo: {len(FAQ)} preguntas escritas en index.html y assets/i18n.js")

if __name__ == "__main__":
    main()
