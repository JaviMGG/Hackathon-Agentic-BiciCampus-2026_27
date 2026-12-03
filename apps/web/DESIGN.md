---
name: BiciCampus
description: Bicis y patinetes compartidos del campus de Vera, contados como un velódromo a pleno sol.
colors:
  tinta: "#1d1a14"
  tinta-suave: "#5b4a2c"
  madera: "#efd9ab"
  papel: "#fffdf8"
  papel-2: "#f8f0df"
  borde-campo: "#7a6a4c"
  azul: "#0b5fa5"
  azul-oscuro: "#084a82"
  azul-cielo: "#7cc6ea"
  azul-tinte: "#e1f0fa"
  linea-negra: "#14130f"
  linea-roja: "#d8232a"
  linea-azul: "#1446c8"
  bici: "#1352c4"
  patinete: "#d2550a"
  patinete-texto: "#b54708"
  dock: "#9b8862"
  ok: "#14602e"
  ok-fondo: "#dcf1e2"
  ok-barra: "#2e9d55"
  aviso: "#7a4b00"
  aviso-fondo: "#fcebc4"
  aviso-barra: "#d99a00"
  mal: "#a3161c"
  mal-fondo: "#fde1df"
  info: "#0b4f88"
  info-fondo: "#dcedf8"
  neutro: "#4d4535"
  neutro-fondo: "#ece4d3"
typography:
  display:
    fontFamily: "Archivo, system-ui, 'Segoe UI', Roboto, sans-serif"
    fontSize: "2.4rem"
    fontWeight: 900
    lineHeight: 0.95
    letterSpacing: "-0.01em"
    fontVariation: "'wdth' 72"
  headline:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 850
    lineHeight: 1
    letterSpacing: "0.005em"
    fontVariation: "'wdth' 72"
  title:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "1.2rem"
    fontWeight: 800
    lineHeight: 1.1
    fontVariation: "'wdth' 85"
  numeral:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "3.1rem"
    fontWeight: 900
    lineHeight: 1
    letterSpacing: "0.02em"
    fontFeature: "'tnum'"
    fontVariation: "'wdth' 68"
  body:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.5
    fontVariation: "'wdth' 100"
  label:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "0.95rem"
    fontWeight: 650
    lineHeight: 1.5
rounded:
  dorsal: "3px"
  s: "10px"
  m: "14px"
  pill: "999px"
spacing:
  xs: "8px"
  s: "12px"
  m: "18px"
  l: "28px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.azul}"
    textColor: "#ffffff"
    rounded: "{rounded.s}"
    padding: "9px 18px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.azul-oscuro}"
  button-secondary:
    backgroundColor: "#ffffff"
    textColor: "{colors.azul}"
    rounded: "{rounded.s}"
    padding: "9px 18px"
    height: "44px"
  button-secondary-hover:
    backgroundColor: "{colors.azul-tinte}"
    textColor: "{colors.azul-oscuro}"
  button-tertiary:
    textColor: "{colors.tinta-suave}"
    padding: "9px 10px"
  input:
    backgroundColor: "#ffffff"
    textColor: "{colors.tinta}"
    rounded: "{rounded.s}"
    padding: "9px 12px"
    height: "44px"
  panel:
    backgroundColor: "{colors.papel}"
    rounded: "{rounded.m}"
    padding: "18px 20px 20px"
  dorsal:
    backgroundColor: "#ffffff"
    textColor: "{colors.tinta}"
    rounded: "{rounded.dorsal}"
    padding: "3px 13px 2px"
  etiqueta-ok:
    backgroundColor: "{colors.ok-fondo}"
    textColor: "{colors.ok}"
    rounded: "{rounded.pill}"
    padding: "2px 10px 2px 8px"
  marcador:
    backgroundColor: "{colors.tinta}"
    textColor: "#ffffff"
---

# Design System: BiciCampus

## Overview

**Creative North Star: "El velódromo a pleno sol"**

La app es la pista Luis Puig vista en un día claro: cabecera azul pista cerrada por la banda côte d'azur y las tres líneas (negra, roja, azul), suelo de tablones de madera clara, paneles de papel blanco y códigos impresos como dorsales de carrera. Los datos se cuentan como unidades a escala (una bici, un patinete, un dock por plaza), nunca como anillos ni porcentajes sueltos.

Densidad de herramienta: todo visible y accionable, sin decoración que no cuente un dato real. El movimiento es rodar: las cosas llegan sobre ruedas que giran según la distancia recorrida.

**Key Characteristics:**
- Archivo variable: ancho condensado (68–85 %) y peso 800–900 para cifras y títulos; ancho normal para el texto.
- Trazo único de 2–2,2 px con puntas redondas en todos los dibujos e iconos (SVG inline).
- Estado por forma + texto + color, nunca solo color.
- Tres líneas de pista bajo cada título de sección.

## Colors

Madera cálida de fondo, un azul de acción y una pareja de series (bici azul, patinete naranja valenciano).

### Primary
- **Azul pista** (`azul`): cabecera, botón principal, foco, caret, cifra de disponibilidad. `azul-oscuro` en hover.

### Secondary
- **Azul bici** (`bici`) y **Naranja patinete** (`patinete`): solo para dibujos y unidades de flota. Para texto del patinete se usa `patinete-texto` (más oscuro, AA).
- **Líneas de pista** (`linea-negra`, `linea-roja`, `linea-azul`): siempre las tres juntas, en este orden.

### Neutral
- **Madera** (`madera`): fondo de página con la textura de tablones. **Papel** (`papel`) para paneles; `papel-2` para celdas de cifras.
- **Tinta** (`tinta`) para texto; **Tinta suave** (`tinta-suave`) para notas y etiquetas secundarias; `borde-campo` para el trazo de campos.
- **Dock** (`dock`): arco de dock libre y unidad no disponible.

### Estados
`ok`, `aviso`, `mal`, `info`, `neutro`: texto sobre su `-fondo`; las variantes `-barra` rellenan medidores (batería, recorrido).

**The Pista Cerrada Rule.** Las líneas negra, roja y azul aparecen siempre como trío, bajo la cabecera y bajo cada título de sección; nunca una sola como acento.

**The Serie Fija Rule.** Azul = bici, naranja = patinete, arco ocre = dock libre, en toda la app. Ningún otro elemento usa esos tonos.

## Typography

**Fuente única:** Archivo variable autoalojada (pesos 100–900, ancho 62–125 %), con `system-ui` de respaldo.

**Character:** El eje de ancho hace el trabajo de la jerarquía: lo condensado y pesado es «cifra de carrera»; el texto corrido vuelve al 100 %.

### Hierarchy
- **Display** (900, 2.4rem, ancho 72 %, mayúsculas): solo la marca en la cabecera.
- **Headline** (850, 1.75rem, ancho 72 %, mayúsculas): títulos de sección.
- **Title** (800, 1.2rem, ancho 76–85 %): nombre de estación, tipo de tarea.
- **Numeral** (850–900, 1.25–3.4rem, ancho 68–72 %, cifras tabulares): dorsales, cifras de calle, KPIs del marcador.
- **Body** (400, 16px, 1.5): texto, notas a 0.93rem en `tinta-suave`.
- **Label** (650, 0.95rem): etiquetas de campo, encima del control.

**The Cifra Condensada Rule.** Todo número que se compara (docks, dorsales, KPIs) va condensado, pesado y con `tabular-nums`; el texto que lo explica va a ancho normal.

## Layout

Contenedor de 1200px centrado con 24px de margen (16px en móvil). Una columna por debajo de 960px.
- **Usuario** (≥960px): columna izquierda 320–380px (Mi préstamo, Reportar incidencia, Mi cuenta) y derecha flexible (Estaciones, luego Buscar vehículos); separación 32px.
- **Operario** (≥960px): dos columnas iguales.
- **Gestor**: tablero de flota a todo el ancho (disponibilidad por unidades + marcador de 5 cifras; 2 columnas en móvil) y ranking debajo.
- Los avisos flotan abajo al centro (máx. 660px); el contenido reserva 168px de margen inferior para no taparse.

**The Escala Común Rule.** Todas las calles de docks comparten la capacidad de la calle más larga, así las estaciones se comparan a simple vista.

## Elevation & Depth

Papel sobre madera: una sola sombra cálida para paneles, más una sombra baja para el dorsal y otra más honda para los avisos flotantes. Hover de botón añade una sombra azul corta.

### Shadow Vocabulary
- **Panel** (`0 1px 0 rgb(74 52 18 / .08), 0 12px 28px -18px rgb(74 52 18 / .55)`): paneles, calles, tarjetas, ranking.
- **Dorsal grande** (`0 1px 1px rgb(29 26 20 / .08), 0 10px 22px -12px rgb(29 26 20 / .45)`): el dorsal de préstamo, girado −1,2°.
- **Aviso** (`0 18px 40px -18px rgb(29 26 20 / .65)`): solo avisos flotantes.

## Shapes

Esquinas suaves en contenedores (14px) y controles (10px); el dorsal es casi recto (3px); etiquetas e insignias de rol son píldoras. Separadores internos discontinuos (1,5px dashed `borde`); entre estaciones, línea negra continua de 1px.

## Components

### Dorsal
Código de vehículo o préstamo como dorsal de papel: fondo blanco, borde fino, cuatro imperdibles en las esquinas, cifra condensada 800 con `tabular-nums`. El grande (préstamo) lleva «BiciCampus» en azul encima, cifra a 3.1rem e imperdibles SVG.

### Calle de docks
Cada estación es una fila: nombre + «Ver vehículos» a la izquierda, la calle (una plaza por bici, patinete o dock libre sobre un raíl de 3px en `tinta`) y las cifras debajo a la derecha. La calle es `role="img"` con un aria-label que dice los tres recuentos. La estación abierta se tiñe de azul muy claro y despliega su ficha de vehículos.

### Etiquetas (tono + forma)
Píldora con marca previa de 8px y texto: **ok** círculo, **aviso** triángulo, **mal** rombo, **info** cuadrado, **neutro** aro hueco.

### Recorrido
Pasos de una incidencia: puntos de 14px unidos por línea de 2px; los hechos rellenos en `tinta-suave`; el actual más grande, en negrita, con anillo del color de su tono.

### Marcador
Tira oscura (`tinta`) con cifras blancas condensadas separadas por reglas verticales al 22 %, como el panel de vueltas. La disponibilidad se muestra como unidades de 12×22px (azul bici = disponible, contorno dock = no).

### Botones
- **Primario:** azul sólido, borde 2px del mismo tono, 44px de alto, peso 700; hover azul oscuro con sombra corta.
- **Secundario:** blanco con borde y texto azul; hover `azul-tinte`.
- **Terciario:** texto subrayado en `tinta-suave`, sin borde.
- **Pequeño:** 38px (32px para «Ver vehículos»). Deshabilitado al 50 % de opacidad.

### Campos
Borde 1,5px `borde-campo`, fondo blanco, 44px, etiqueta en negrita encima. Hover y foco pasan el borde a azul; el foco añade un halo de 4px al 15 %. Select con flecha SVG azul.

### Avisos con línea de meta
Resultado de la última acción: fondo `ok-fondo`/`mal-fondo` con borde de su tono, icono, texto y `code` en una pastilla. El aviso de éxito lleva una línea de meta: bandera a cuadros y una bici que la cruza. Errores de API siempre `{ code, message }` en `role="alert"`.

### Movimiento
Todo bajo `prefers-reduced-motion: no-preference`; curva de salida única `cubic-bezier(0.16, 1, 0.3, 1)`.
- **Roll-in de la calle:** cada vehículo entra 56px desde la izquierda en 0,75s, escalonado 70ms por estación y 32ms por plaza; las ruedas giran en proporción a la distancia (bici −540°, patinete −990°: rueda más pequeña, más vueltas). Los docks libres se levantan (`scaleY`).
- **Cabecera:** la rueda de la marca da una vuelta frenando (1,6s) y la bici cruza la pista desde fuera de pantalla (2,6s) con las ruedas girando.
- **En ruta:** mientras dura el préstamo, la carretera discontinua corre en bucle (0,5s lineal) y las ruedas giran sin fin; el vehículo traquetea seis veces y para.
- Resto: ficha que se abre (0,28s), aviso que sube (0,32s), cifras del marcador escalonadas 80ms, latido del paso actual 3 veces, barras que se llenan desde la izquierda, pulsación de botón a 0,97.

## Do's and Don'ts

### Do:
- **Do** acompañar cada color de estado con su forma y su texto (círculo, triángulo, rombo, cuadrado, aro).
- **Do** dibujar vehículos y docks a escala, uno por unidad, con trazo único de 2,2px y puntas redondas.
- **Do** mantener el foco visible: contorno de 3px en `azul` con 2px de separación; amarillo `#ffd54a` sobre la cabecera azul.
- **Do** usar pares AA: texto `tinta`/`tinta-suave` sobre `madera` o `papel`; cada tono de estado sobre su `-fondo`; `patinete-texto` para texto naranja.
- **Do** meter cualquier animación nueva dentro de `prefers-reduced-motion: no-preference` y hacer que las ruedas giren en proporción a lo recorrido.

### Don't:
- **Don't** mostrar la disponibilidad como anillo o porcentaje suelto: se cuentan unidades.
- **Don't** usar el azul bici o el naranja patinete para nada que no sea su serie.
- **Don't** usar una sola línea de pista como acento; van las tres.
- **Don't** escribir texto naranja con `patinete` (no alcanza AA); usa `patinete-texto`.
- **Don't** usar iconos de fuente ni glifos: solo SVG inline de trazo.
