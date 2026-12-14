"""Generate the static HIRO Studio page with Python 3.9+."""
from html import escape
from pathlib import Path
import base64
import json
import subprocess
import sys
import tempfile
import os
import re

SOURCE = Path(__file__).resolve().parent
ROOT = SOURCE.parent
OUTPUT = ROOT / "dist" if (ROOT / "dist" / "studio").exists() else ROOT
PHONE = ""
EMAIL = "santiagoguerrerogallego2@gmail.com"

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


def samples():
    data = json.loads((SOURCE / "languages.json").read_text(encoding="utf-8"))
    buttons, cards = [], []
    tokens = re.compile(r"""("[^"]*"|'[^']*'|\b(?:const|double|struct|function|public|record|return|string|number|from|import|for|in|bool|false|true|this|with|type|SELECT|FROM|AS|WHERE|GROUP|BY|ORDER|DESC)\b|\b\d+\b)""")
    for i, item in enumerate(data):
        label, path = escape(item["label"]), escape(item["file"])
        buttons.append(f'<button type="button" aria-controls="lang-{i}" aria-pressed="{str(i==0).lower()}" data-file="{path}">{label}</button>')
        code = []
        for line in item["code"].splitlines():
            spans = []
            for index, word in enumerate(tokens.split(line)):
                if index % 2:
                    style = "value" if word[0] in "'\"" or word.isdigit() else "key"
                    spans.append(f'<span class="{style}">{escape(word)}</span>')
                else:
                    spans.append(escape(word))
            code.append('<span class="line">' + ''.join(spans) + '</span>')
        hidden = ' hidden' if i else ''
        cards.append(f'<div id="lang-{i}"{hidden}><pre><code>{"".join(code)}</code></pre><p>{escape(item["purpose"])}</p></div>')
    return ''.join(buttons), ''.join(cards)


def assemble_geometry():
    with tempfile.TemporaryDirectory() as tmp:
        compiler = os.getenv("CXX", "c++")
        executable = str(Path(tmp) / "orrery")
        model = Path(tmp) / "mesh.bin"
        subprocess.run([compiler, "-std=c++17", "-O2", str(ROOT / "tools" / "orrery.cpp"), "-o", executable], check=True)
        subprocess.run([executable, str(model)], check=True)
        data = base64.b64encode(model.read_bytes()).decode("ascii")
        (OUTPUT / "studio" / "geometry.js").write_text(f'window.hiroMesh="{data}"\n', encoding="ascii")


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
    langs, snippets = samples()
    fields = {
        "languages": langs,
        "samples": snippets,
        "projects": "".join(project(i, item) for i, item in enumerate(PROJECTS)),
        "services": "".join(service_row(i, item) for i, item in enumerate(SERVICES)),
        "faq": "".join(f'<details><summary>{q}<i class="toggle"></i></summary><p>{a}</p></details>\n' for q, a in FAQ),
        "options": "".join(f'<option>{name}</option>' for name, *_ in SERVICES),
        "phone": phone,
        "email": escape(email),
        "contact": "".join(contact),
        "how": "Cuéntame qué necesitas. Podrás revisar tu solicitud antes de enviármela." if contact else
               "Puedes copiar la solicitud o compartirla por WhatsApp con tu contacto de HIRO.",
    }
    template = (SOURCE / "template.html").read_text(encoding="utf-8")
    return re.sub(r"{{(\w+)}}", lambda match: fields[match[1]], template)


PRODUCTS = [
    ("web", "HIRO Web", 299900, "shape1", "Página de presentación",
     ["Hasta cinco secciones", "Diseño para celular y computador", "Formulario de contacto"]),
    ("data", "HIRO Data", 199900, "shape2", "Reporte en Excel",
     ["Una plantilla para tus datos", "Cálculos con fórmulas", "Resumen de indicadores"]),
    ("systems", "HIRO Systems", 499900, "hero", "Prototipo de sistema interno",
     ["Un flujo de trabajo", "Registro de solicitudes", "Seguimiento por estado"]),
]


def render_shop(email=EMAIL):
    if not email or not re.fullmatch(r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}", email):
        raise ValueError("A valid shop email is required")
    source = (SOURCE / "template.html").read_text(encoding="utf-8")
    symbols = source[source.index('  <svg class="symbols"'):source.index('  <a href="#contenido"')]
    cards, rows = [], []
    for key, name, price, image, subtitle, features in PRODUCTS:
        cop = f"${price:,}".replace(",", ".")
        benefits = "".join(f"<li>{icon('check')}{escape(feature)}</li>" for feature in features)
        name = escape(name)
        cards.append(f"""
      <article class="service-card {key}" id="{key}" data-price="{price}">
        <div class="product-image"><img src="studio/{image}.webp" alt=""></div>
        <div class="description">
          <h2>{name}</h2>
          <p>{escape(subtitle)}</p>
          <ul>{benefits}</ul>
          <div class="price"><small>Desde</small><strong>{cop}</strong> COP</div>
          <button class="btn primary buy" aria-haspopup="dialog" aria-label="Agregar {name} al carrito">
            {icon('bag')}<span>Agregar al carrito</span>
          </button>
        </div>
      </article>""")
        rows.append(f"""
        <div class="cart-row" data-id="{key}" hidden>
          <div><strong>{name}</strong><div class="unit">{cop} por unidad</div></div>
          <div class="stepper">
            <button data-minus aria-label="Restar una unidad de {name}">−</button><output aria-label="Cantidad de {name}"></output>
            <button data-plus aria-label="Sumar una unidad de {name}">+</button>
          </div>
          <button data-remove aria-label="Quitar {name}">Quitar</button><b class="subtotal"></b>
        </div>""")
    fields = dict(email=escape(email), products="".join(cards), rows="".join(rows), symbols=symbols,
                  back=icon("left"), next=icon("right"), bag=icon("bag"), copy=icon("copy"), close=icon("close"))
    template = (SOURCE / "shop.html").read_text(encoding="utf-8")
    return re.sub(r"{{(\w+)}}", lambda match: fields[match[1]], template)


def compile_shop():
    subprocess.run(["node", "--disable-warning=ExperimentalWarning", str(ROOT / "tools" / "compile.mjs"),
                    str(SOURCE / "shop.ts"), str(OUTPUT / "studio" / "shop.js")], check=True)


if __name__ == "__main__":
    if "--mesh" in sys.argv:
        assemble_geometry()
    if "--shop" in sys.argv:
        compile_shop()
    address = os.getenv("HIRO_EMAIL", EMAIL)
    page = render(os.getenv("HIRO_PHONE", PHONE), address)
    shop = render_shop(address)
    (OUTPUT / "index.html").write_text(page, encoding="utf-8")
    (OUTPUT / "tienda.html").write_text(shop, encoding="utf-8")
