# Datos: zonas susceptibles de inundación en Coahuila (TR100)

Estudio elaborado por CEDIL (Centro de Estudios y Divulgación para la Libertad A.C.) a solicitud de El Coahuilense. Diciembre de 2026.

## Archivos

| Archivo | Qué contiene |
|---|---|
| `Inundabilidad_TR100_Coahuila_tablas.xlsx` | Municipios, localidades, CP de Saltillo y CP de Coahuila. Los porcentajes están calculados con fórmulas. |
| `Inundabilidad_Coahuila_QGIS.zip` | Proyecto de QGIS con el ráster de 30 m recortado a Coahuila, un ráster de densidad de 240 m, un GeoPackage con estilos y las tablas. Trae su propio `LEEME.txt`. |
| `csv/municipios_coahuila_TR100.csv` | 38 municipios |
| `csv/localidades_coahuila_TR100.csv` | 860 localidades con polígono (59 urbanas y 800 rurales) |
| `csv/codigos_postales_coahuila_TR100.csv` | 1,315 polígonos de código postal con sus asentamientos |

## Campos

| Campo | Significado |
|---|---|
| `area_km2`, `area_ha` | Superficie dentro del ráster (celdas de 30 m) |
| `inund_km2`, `inund_ha` | Superficie clasificada como susceptible |
| `pct_inund` | Porcentaje susceptible (`inund / area × 100`) |
| `urb_area_ha`, `urb_inund_ha`, `urb_pct_inund` | Lo mismo, solo dentro de las localidades urbanas del municipio |
| `pob2020`, `viv2020`, `pob`, `viv` | Censo de Población y Vivienda 2020 (INEGI) |
| `cp`, `municipio_sepomex`, `zona`, `asentamientos` | Código postal y su registro en el Catálogo Nacional de Códigos Postales |

## Fuentes

- **Índice de inundabilidad, periodo de retorno de 100 años.** CENAPRED–CONAGUA, Atlas Nacional de Riesgos. Ráster de 30 m, región Noreste (ITRF92 / LCC, EPSG:6362). El método se basa en el índice topográfico de Beven y Kirkby, con factores edafológicos, hidrológicos y de precipitación sobre el continuo de elevaciones de INEGI (Uribe-Alcántara, Montes-León y García-Celis, *Tecnología y Ciencias del Agua*; Montes, 2011).
- **Límites municipales y localidades.** Marco Geoestadístico de INEGI, versión en GeoJSON del repositorio `MacWilliXD/INEGI-geojson` (geometrías simplificadas).
- **Polígonos de códigos postales.** SEPOMEX en datos.gob.mx, repositorio `open-mexico/mexico-geojson`. La fecha de corte de los polígonos no está documentada.
- **Asentamientos por código postal.** Catálogo Nacional de Códigos Postales, Correos de México, corte del 12 de noviembre de 2026. Correos de México lo distribuye gratis para uso particular y no permite comercializarlo.

## Advertencias

- Es un índice de susceptibilidad. Marca de forma preliminar dónde la topografía favorece que el agua se acumule o escurra con una lluvia de 100 años de periodo de retorno. No da profundidades ni velocidades.
- No considera colectores pluviales, bordos, canalizaciones ni obras recientes.
- Las celdas de 30 m ensanchan los cauces angostos. Dentro de la ciudad, el porcentaje de un CP puede sobreestimarse donde hay arroyos encauzados.
- Los límites municipales están simplificados, así que las superficies por municipio son aproximadas (±1–2 %).
- 298 polígonos de CP no tienen equivalente en el catálogo vigente (códigos dados de baja o renumerados). Aparecen sin municipio ni asentamientos.
- Un CP agrupa varias colonias. Su porcentaje es un promedio del polígono.
