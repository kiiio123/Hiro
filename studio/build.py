"""Generate the static HIRO Studio page with Python 3.9+."""
from html import escape
from pathlib import Path
import os
import re

SOURCE = Path(__file__).resolve().parent
ROOT = SOURCE.parent
OUTPUT = ROOT / "dist" if (ROOT / "dist" / "studio").exists() else ROOT
PHONE = ""
EMAIL = ""

PROJECTS = [
    ("bruma", "Bruma", "Arquitectura", "Web corporativa", "Espacios para<br>habitar.", "Ver colección",
     "Patio de una casa de arcos blancos junto al mar", "Recorre la casa y explora sus espacios."),
    ("origen", "Origen", "Café de especialidad", "Tienda virtual", "De la finca<br>a tu taza.", "Elegir café",
     "Bolsa de café, granos tostados y una taza", "Elige la molienda y arma un pedido."),
    ("cumbre", "Cumbre", "Turismo", "Landing page", "Más allá<br>del valle.", "Ver rutas",
     "Excursionista frente a las montañas al atardecer", "Compara rutas y planea una salida."),
]

SERVICES = [
    ("Landing page", "page", "Recibir solicitudes", "Para anunciar una apertura, llenar un evento o conseguir reservas. Una sola página guía al visitante desde la primera pregunta hasta el formulario o el chat.",
     ["Diseño de una página", "Formulario o WhatsApp", "Secciones de oferta y preguntas"]),
    ("Web corporativa", "layers", "Presentar tu empresa", "Para que tus clientes entiendan qué haces, vean tu trabajo y sepan a quién escribir. Cada servicio puede tener su propia página.",
     ["Arquitectura del sitio", "Portafolio de proyectos", "Páginas de servicios y contacto"]),
    ("Tienda virtual", "bag", "Vender en línea", "Para mostrar tus productos y recibir pedidos. Definimos cómo mostrar las variantes, calcular el envío y cobrar según la operación de tu negocio.",
     ["Catálogo y fichas de producto", "Carrito de compras", "Opciones de pago y entrega"]),
]

FAQ = [
    ("¿Cuánto cuesta crear mi página?", "El precio depende de las secciones, el contenido y las funciones. Un menú con pedidos por WhatsApp tiene un alcance distinto al de una tienda con pagos en línea. Cuéntanos qué necesitas para recibir una propuesta a medida."),
    ("¿Cómo es el proceso y cuánto tarda?", "Definimos el objetivo, el contenido y un calendario. Primero revisas el diseño. Con tu aprobación pasamos al desarrollo, probamos la web en celular y computador y acordamos la fecha de publicación contigo."),
    ("¿Necesito comprar dominio y alojamiento?", "Si ya tienes dominio y alojamiento, revisamos si sirven para tu proyecto. Si empiezas desde cero, te ayudamos a comparar opciones y detallamos los costos de renovación antes de contratar."),
    ("¿Qué pasa si todavía no tengo textos o fotos?", "Podemos empezar con tus redes, un catálogo o referencias de sitios que te gustan. En la propuesta separamos el material que aportarás y el que tendremos que crear."),
    ("¿Puedo actualizar mi página después?", "Sí. Si quieres editar productos, precios o proyectos por tu cuenta, lo contemplamos desde el diseño para incluir un panel de administración y explicarte cómo usarlo."),
]

def icon(name):
    return f'<svg aria-hidden="true" class="icon"><use href="#i-{name}"/></svg>'


def project(index, data):
    slug, name, sector, service, heading, action, alt, teaser = data
    return f"""
      <article class="project {slug}">
        <button type="button" class="cover" data-open="{slug}" aria-label="Probar demo de {name}. {teaser}" aria-haspopup="dialog">
          <img src="studio/project{index}.webp" width="1024" height="508" loading="lazy" alt="{alt}">
          <span class="sample" aria-hidden="true">
            <span class="sample-top"><strong>{name}</strong><span class="sample-nav">Estudio &nbsp; &nbsp; &nbsp; Obras &nbsp; &nbsp; &nbsp; Contacto</span>{icon('menu')}</span>
            <span class="sample-heading">{heading}</span>
            <span class="sample-action">{action}</span>
          </span>
        </button>
        <div class="caption">
          <div><h3>{name}</h3><p>{sector} <span>·</span> {service}</p></div>
          <button class="subtle try" type="button" data-open="{slug}" aria-haspopup="dialog" aria-label="Probar demo de {name}">Probar demo {icon('expand')}</button>
        </div>
      </article>"""


def service_row(index, data):
    name, symbol, intent, description, benefits = data
    items = "".join(f"<li>{icon('check')}{benefit}</li>" for benefit in benefits)
    opened = " open" if index == 0 else ""
    return f"""
      <details name="service"{opened}>
        <summary>{icon(symbol)}<span>{name}<small>{intent}</small></span><i class="toggle"></i></summary>
        <div class="offering">
          <p>{description}</p><ul>{items}</ul>
          <a class="text-link" href="#contacto" data-service="{name}">Cotizar este servicio</a>
        </div>
      </details>"""


def render(phone="", email=""):
    if phone and not re.fullmatch(r"[1-9][0-9]{7,14}", phone):
        raise ValueError("Use international phone digits without prefixes or spaces")
    if email and not re.fullmatch(r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}", email):
        raise ValueError("Enter a business email address")
    contact = []
    if phone:
        contact.append(f'<a href="https://wa.me/{phone}" target="_blank" rel="noopener">WhatsApp +{phone}</a>')
    if email:
        contact.append(f'<a href="mailto:{email}">{escape(email)}</a>')
    fields = {
        "projects": "".join(project(i, item) for i, item in enumerate(PROJECTS)),
        "services": "".join(service_row(i, item) for i, item in enumerate(SERVICES)),
        "faq": "".join(f'<details><summary>{q}<i class="toggle"></i></summary><p>{a}</p></details>\n' for q, a in FAQ),
        "options": "".join(f'<option>{name}</option>' for name, *_ in SERVICES),
        "phone": phone,
        "email": escape(email),
        "contact": "".join(contact),
        "how": "Revisa tu solicitud y confirma el envío en tu aplicación." if contact else
               "Puedes copiar la solicitud o compartirla por WhatsApp con tu contacto de HIRO.",
    }
    template = (SOURCE / "template.html").read_text(encoding="utf-8")
    return re.sub(r"{{(\w+)}}", lambda match: fields[match[1]], template)


if __name__ == "__main__":
    page = render(os.getenv("HIRO_PHONE", PHONE), os.getenv("HIRO_EMAIL", EMAIL))
    (OUTPUT / "index.html").write_text(page, encoding="utf-8")
