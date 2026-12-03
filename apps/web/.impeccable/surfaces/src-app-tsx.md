---
version: 1
slug: "src-app-tsx"
primary_target: "src/App.tsx"
related_targets: ["src/VistaUsuario.tsx","src/VistaOperario.tsx","src/VistaGestor.tsx"]
---

# Superficie: app web BiciCampus (apps/web/src)

Modo: Operate. Tres vistas por rol (usuario, operario, gestor) tras un selector de usuario de demo. Demo de hackathon en portátil y proyector; también móvil.
Restricciones: castellano, euros con coma, hora de Madrid, sin mapa ni tiempo real, sin dependencias nuevas, errores { code, message } en role="alert", prefers-reduced-motion.
Decisión: sin ronda con el usuario (brief del equipo: no preguntar). Se construye la dirección asignada por el roll.

## Direction contract

THESIS: BiciCampus es el velódromo del campus: cada estación es una calle de docks donde se ven las bicis y patinetes aparcados, que ruedan hasta su sitio. Rechaza la lista de tarjetas blancas con tres cifras y un punto verde.
OWN-WORLD: velódromo Luis Puig a pleno sol: cabecera azul pista (côte d'azur) cerrada por las líneas negra, roja y azul de la pista; suelo de madera de pista clara; paneles blancos de dorsal; dorsales (rectángulo blanco, cifra condensada negra, cuatro imperdibles) para códigos de vehículo y préstamo; Archivo variable, ancho condensado y peso 800 para cifras y títulos, ancho normal para el texto. Estado por forma además de color: bici, patinete, dock vacío.
STORY: el jurado entiende de un vistazo cuántas bicis, patinetes y docks hay en cada estación; el usuario desbloquea, reserva o devuelve; el operario avanza incidencias y tareas por su recorrido; el gestor lee la flota como unidades, no como un anillo.
FIRST VIEWPORT: cabecera azul con marca, selector y las líneas de pista por las que entra una bici; debajo, a 1280 px, columna izquierda con «Mi préstamo» como dorsal grande con la bici en ruta y su formulario de devolución; columna derecha, «Estaciones»: 8 calles con iconos de bici, patinete y dock vacío a escala, cada una con «Ver vehículos». Acción primaria: Devolver / Desbloquear.
FORM: candidato 5 de la lista (velódromo y gráfica de carrera ciclista), seed: 60ff1f50ee998254. Raises: precisión de trazo único en todas las líneas (de centre-rail), unidades contadas a escala en vez de anillos (de star atlas), estado por forma y no solo por tono (de emission-line rail), el cambio reciente resaltado hasta que se lee (de boarding pass).
Firma: la calle de docks que se llena rodando (roll-in escalonado, ruedas que giran) y la bici que cruza la cabecera.
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
