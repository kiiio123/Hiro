# HIRO Studio

Portafolio de Santiago Guerrero Gallego y tienda de servicios de HIRO Studio en Medellín. La rama `hiro-studio` mantiene el proyecto separado de KIO en `main`.

## Probar el sitio

Los archivos necesarios para navegar ya están generados. En GitHub, abre `index.html` o sirve la raíz con `python -m http.server 8000` y visita http://localhost:8000/. En la estructura que incluye `dist/`, sirve solo esa carpeta con `python -m http.server 8000 --directory dist`.

- `index.html` contiene la portada, perfil, ejemplos de código, demos, servicios, preguntas y cotización.
- `tienda.html` muestra el catálogo y permite preparar un pedido.
- `studio/site.css`, `portfolio.css` y `shop.css` definen la presentación. Los archivos públicos de estilos, imágenes, tipografías y scripts se encuentran en `dist/studio/` cuando existe `dist/`.
- `studio/site.js` controla el recorrido, el selector de lenguajes, las demos, el reel y la solicitud de cotización. Bruma, Origen y Cumbre son demostraciones ficticias.
- `studio/scene.js` representa el modelo con WebGL y sombreadores GLSL. Puede proyectar la misma geometría en Canvas 2D si WebGL no está disponible. Arrastra la escultura o usa las flechas izquierda y derecha con el foco en la escena. Puedes pausar el movimiento y el sitio respeta la configuración de movimiento reducido.
- Los archivos de `studio/fonts/` incluyen sus licencias SIL OFL.

## Editar y generar

Cambia las plantillas `studio/template.html` y `studio/shop.html`, los textos y precios en `studio/build.py` y los ejemplos en `studio/languages.json`. Los ejemplos ilustran lo que Santiago usa o estudia. El ejemplo de C# es una práctica de modelado de productos.

Regenera el HTML con Python 3.9 o posterior.

```sh
python studio/build.py
python -B -m unittest discover -s tests -p "test_*.py"
```

Después de cambiar el modelo en `tools/orrery.cpp`, añade `--mesh` para compilarlo con C++17 y generar `geometry.js`. Puedes indicar el compilador mediante `CXX`. Tras editar `studio/shop.ts`, añade `--shop` para generar `shop.js` mediante Node.js 24. El generador transforma TypeScript en JavaScript sin comprobar tipos. Para reconstruir todo de una vez, ejecuta lo siguiente.

```sh
python studio/build.py --mesh --shop
```

## Pedidos y cotizaciones

El catálogo usa precios iniciales en COP. `HIRO_EMAIL` permite sustituir el correo configurado en `studio/build.py`. La tienda necesita un destinatario válido. `HIRO_PHONE` permite usar WhatsApp para el formulario de cotización con indicativo internacional y solo dígitos. El sitio muestra los datos de contacto en la página.

El carrito guarda en almacenamiento local las cantidades por servicio, entre una y nueve unidades de cada uno. Calcula el valor desde los precios del catálogo. Los campos del pedido se usan solo para preparar el resumen en el navegador. El cliente puede copiarlo o abrir el correo y confirmar el envío desde su aplicación. No hay cobros automáticos, registro de pedidos en servidor ni pasarela de pago.

Al revisar una versión, prueba el giro y la pausa, el menú móvil, los seis lenguajes, las demos, el reel, la persistencia del carrito, los valores y los destinatarios de ambos formularios. Puedes inspeccionar los enlaces generados sin enviar mensajes.
