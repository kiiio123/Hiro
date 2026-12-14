# HIRO Studio

Sitio comercial de diseño y desarrollo web de HIRO Studio en Medellín. La rama `hiro-studio` mantiene este proyecto separado del portafolio KIO en `main`.

## Edición

- `studio/build.py` genera la página, valida los canales comerciales y contiene los textos de los proyectos, servicios y preguntas.
- `studio/template.html` define las secciones, el formulario y los diálogos.
- `studio/site.css` y `studio/site.js` controlan la presentación, las demos, el reel y la preparación de solicitudes.
- `studio/fonts/` incluye las tipografías locales y sus licencias SIL OFL.

En el repositorio de GitHub, los archivos estáticos están en la raíz y en `studio/`. En el proyecto de publicación privada se agrupan bajo `dist/`. El generador admite las dos estructuras. El sitio se puede alojar como HTML estático. Solo se necesita Python 3.9 o posterior para regenerarlo.

```sh
python studio/build.py
python -m unittest discover -s tests -p "test_studio.py"
```

Para probarlo en GitHub tras descargar la rama, abre `index.html` o ejecuta `python -m http.server 8000` en la raíz y visita http://localhost:8000/. En la estructura con `dist/`, sirve únicamente esa carpeta.

## Solicitudes de cotización

Configura `PHONE` o `EMAIL` en el generador, o define las variables de entorno `HIRO_PHONE` y `HIRO_EMAIL`, y vuelve a generar la página. Usa solo datos comerciales que puedan mostrarse en la web. El teléfono debe incluir el indicativo internacional y solo dígitos. Si configuras ambos, el formulario abre WhatsApp y también muestra el enlace al correo.

Sin un destinatario configurado, el visitante puede copiar el resumen o elegir a quién compartirlo en WhatsApp. No se guardan datos del formulario en un servidor ni se envían mensajes automáticamente.

## Demostraciones

Bruma, Origen y Cumbre son conceptos ficticios. Las cantidades, fechas y valores de ejemplo se calculan en el navegador. Cerrar la demo elimina su selección, salvo la referencia que el visitante decida llevar a la cotización.

Antes de publicar cambios, comprueba la navegación móvil, el modo de movimiento reducido, las tres demos, el reel, la solicitud y el destino del enlace de contacto.
