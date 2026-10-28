# Yaku · Ojos del Territorio

Observatorio ambiental comunitario de la cuenca de Salinas Grandes y Laguna de Guayatayoc (Jujuy y Salta, Argentina).
Muestra con imágenes satelitales y palabras simples qué pasa con el agua, las vegas, la lluvia, la nieve y los glaciares, y suma los registros de monitores comunitarios.

Creada por Fundación Puna. Libre y gratuita para las comunidades de la cuenca y para todos los pueblos que quieran cuidar su agua y su territorio. Ver `LICENCIA.md`.

## Cómo está hecho

- Página estática: `index.html`, `estilos.css`, `app.js` (MapLibre GL 4.7.1).
- `capas.js`: la lista de capas. Para sumar una capa, se copia un bloque; no hace falta tocar `app.js`.
- `recorrido.js`: los pasos del recorrido guiado.
- `datos/`: límite de la cuenca, glaciares, lluvia, resúmenes y las imágenes calculadas en Google Earth Engine (`datos/ee/`).
- Las herramientas que generan los datos están en el proyecto completo (carpeta `herramientas/`, en Python).

Los datos de las comunidades siguen los principios CARE: solo se publican los registros autorizados, sin lugares sensibles y con la ubicación corrida unos 500 metros.
