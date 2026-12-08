# Coahuila: zonas susceptibles de inundación

Mapa interactivo del Índice de inundabilidad para una lluvia de 100 años de periodo de retorno (CENAPRED–CONAGUA) en Coahuila. Incluye el detalle por municipio, por localidad y por código postal, con buscador de CP y colonias.

Estudio elaborado por **CEDIL** (Centro de Estudios y Divulgación para la Libertad A.C.) a solicitud de **El Coahuilense**.

Es un sitio estático: no necesita servidor ni base de datos.

## Publicarlo con GitHub Pages

1. En *Settings → Pages*, en "Build and deployment", elige *Deploy from a branch*, la rama `main` y la carpeta `/ (root)`. Guarda.
2. En unos minutos el sitio queda en `https://<usuario>.github.io/inundabilidad-coahuila/`.

Para insertarlo en una nota:

```html
<iframe src="https://<usuario>.github.io/inundabilidad-coahuila/" width="100%" height="900" style="border:0" loading="lazy" title="Zonas susceptibles de inundación en Coahuila"></iframe>
```

Cada código postal y cada municipio tiene su propio enlace: `#cp=25130` o `#mun=05030`.

## Probarlo en tu computadora

```
python3 -m http.server 8000
```

y abre `http://localhost:8000`. Hace falta un servidor local porque el navegador no carga los datos si se abre el archivo con doble clic.

## Estructura

| Ruta | Qué es |
|---|---|
| `index.html` | La página, con el texto de "Cómo se hizo" y las descargas |
| `css/estilos.css` | Estilos |
| `js/app.js` | Mapa, buscador, listas e interacción |
| `data/` | Capas del mapa: municipios, códigos postales, localidades urbanas y `capas.json` (posición de las imágenes) |
| `img/` | Zonas susceptibles (celdas de 30 m para 11 zonas urbanas y densidad de 150 m para el resto del estado) y logos de CEDIL y El Coahuilense |
| `mapas/` | Mapas estáticos en alta resolución |
| `descargas/` | Excel, CSV, paquete de QGIS y diccionario de datos (`LEEME.md`) |
| `vendor/maplibre-gl/` | MapLibre GL JS 5.24 (licencia BSD-3) |

## Cambios frecuentes

- **Colores y cortes de la escala**: constantes `CORTES` y `COLORES` al inicio de `js/app.js`.
- **Vista inicial**: constante `INICIO` en `js/app.js`.
- **Mapa base**: `ESTILO_MAPA` en `js/app.js`. Hoy usa OpenFreeMap (gratuito y sin clave). Si no carga, la página usa un fondo liso y sigue funcionando.

## Fuentes

- Índice de inundabilidad TR100, Atlas Nacional de Riesgos (CENAPRED–CONAGUA).
- Marco Geoestadístico y Censo de Población y Vivienda 2020 (INEGI).
- Polígonos de códigos postales: SEPOMEX en datos.gob.mx.
- Asentamientos: Catálogo Nacional de Códigos Postales, Correos de México (corte del 12 de noviembre de 2026).
- Mapa base: OpenFreeMap, datos de © OpenStreetMap.

Detalle de métodos y advertencias en [`descargas/LEEME.md`](descargas/LEEME.md).
