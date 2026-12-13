"""Run python studio/build.py to rebuild the static storefront."""
from pathlib import Path
from html import escape
import re

root = Path(__file__).resolve().parent
phone = ''
email = ''
projects = [
    ('Bruma', 'Arquitectura', 'Web corporativa', 'Fachada de arquitectura contemporánea', 'Espacios para vivir.', 'Un recorrido por las obras del estudio que termina en una solicitud de asesoría.', 'Ver obras'),
    ('Origen', 'Café de especialidad', 'Tienda virtual', 'Empaque de café y taza', 'De la finca a tu taza.', 'El cliente compara perfiles de sabor, elige la molienda y arma su pedido.', 'Elegir café'),
    ('Cumbre', 'Turismo', 'Landing page', 'Cumbres al atardecer', 'Más allá del valle.', 'Una página para comparar rutas, consultar fechas y pedir una reserva desde el celular.', 'Explorar rutas')
]
cards = []
for i,(brand,sector,service,alt,title,body,cta) in enumerate(projects,1):
    cards.append(f'''<article>
    <div class="preview"><img loading="lazy" src="studio/project{i-1}.webp" alt="{alt}">
    <div class="mock" aria-hidden="true"><strong>{brand}</strong><span>☰</span><em>{title}</em><small>{cta} ↗</small></div></div>
    <div class="copy"><small>0{i} / 03 · {sector}</small><h3>{brand}</h3><p>{body}</p><a href="#contacto" data-service="{service}">Quiero una {service.lower()} ↗</a></div></article>''')
if phone and not re.fullmatch(r'[1-9][0-9]{7,14}',phone):
    raise ValueError("Use international digits")
page = (root/'template.html').read_text(encoding='utf8')
for key,value in {'cards':''.join(cards),'phone':phone,'email':escape(email)}.items():
    page = page.replace('{{'+key+'}}',value)
(root.parent/'index.html').write_text(page,encoding='utf8')
