// =====================================================================
// TEXTOS DE LAS FICHAS DE ANDALGALÁ — se pueden editar sin tocar app.js
//
// Reglas (prompt de seguimiento, 17/12/2026):
//   ● Se ve: lo que muestra la imagen.  ■ Qué dicen los papeles: con documento y hoja.  ○ Falta confirmar.
//   No acusa, no exige, no dice quién lo hizo. Las preguntas se escriben como preguntas.
//   Sin superficies de plataformas: se dice «creció». Largos redondeados y con «unos».
//   Frases cortas. Una palabra entre [[ ]] se toca y abre su explicación (ver PALABRAS, abajo).
//
// Pausa B (18/12/2026): las seis fichas y las cuatro tarjetas, con los textos del prompt de seguimiento.
// =====================================================================

const CREDITO = 'Hecho por Fundación Puna para la Asamblea El Algarrobo.';

// Palabras que se tocan y se explican en una línea
const PALABRAS = {
  huella: 'Camino angosto abierto con máquina.',
  explanada: 'Lugar del cerro aplanado con máquina, por ejemplo para perforar.',
  'traza débil': 'Marca apenas visible de un paso o camino viejo.',
  resolución: 'Papel del gobierno que autoriza una obra.',
  'pedido de 2025': 'Resumen que la empresa presentó en 2025 para sumar 55 pozos.',
  'informe de 2026': 'Informe de impacto ambiental que presentó la empresa en mayo de 2026.',
  caudal: 'Cuánta agua pasa por el río en un tiempo.',
  pH: 'Mide qué tan ácida es el agua. 7 es neutra; cuanto más bajo, más ácida.',
  'nivel guía': 'Valor de referencia que fija la norma para la calidad del agua.'
};

// Frases que se repiten en «Cómo lo sabemos»
const SATELITE = 'Comparamos imágenes del satélite europeo Sentinel-2, que ve detalles de unos 10 metros.';
const ENTRE_FECHAS = 'Cuándo apareció lo vimos en otras imágenes del mismo satélite, entre esas dos fechas.';
const TRAZO = 'El trazo en el mapa es aproximado. Nadie lo verificó todavía en el terreno.';
const ANGOSTO = 'Lo que puede no verse: un camino angosto, de menos de 10 metros de ancho.';
const COPERNICUS = 'Contiene datos Copernicus Sentinel modificados (2023–2026).';

// Cambios que se ven en el cerro, de 2023 a 2026
// cartel: texto en el mapa, al lado del número. tarjeta: la tarjeta que abre «¿Qué dijo la empresa?».
const CAMBIOS_TOTAL = 6;
const CAMBIOS = [
  {
    n: 1,
    titulo: 'Una [[huella]] nueva al norte',
    cartel: 'Huella nueva (trazo aproximado)',
    antes: { fecha: '6 nov 2023', imagen: 'img/cambios/c1_antes.webp' },
    despues: { fecha: '20 nov 2026', imagen: 'img/cambios/c1_despues.webp' },
    seVe: 'Unos 1.500 metros, con [[explanada]]s. El 26 de septiembre de 2026 había una [[traza débil]]. El 10 de noviembre ya estaba abierta.',
    documento: {
      texto: 'No la encontramos en el mapa de caminos de 2025 ni en los mapas 3.5, 3.6 y 3.7 de 2026. La [[resolución]] 1000 de 2024 aprobó un pozo, el ART23-03, justo donde empieza esta huella. Dijo que para ese pozo se usarían caminos y plataformas existentes.',
      fuentes: ['[[pedido de 2025]], hoja 7 (mapa de caminos)', '[[informe de 2026]], mapas 3.5 (hoja 372), 3.6 y 3.7', 'Resolución 1000 de 2024, hojas 3 y 5']
    },
    falta: 'Qué [[resolución]] la autoriza.',
    tarjeta: 1,
    comoLoSabemos: [
      SATELITE,
      'Fechas: 6 de noviembre de 2023, 26 de septiembre, 10 y 20 de noviembre de 2026.',
      TRAZO, ANGOSTO,
      'Las coordenadas de la resolución no dicen el sistema. Las tomamos como UTM 19 Sur, porque así coinciden con los pozos del túnel del pedido de 2025.',
      'Las plataformas de estos pozos miden entre 40 y 45 m²: son más chicas que un píxel del satélite y no se ven.',
      COPERNICUS
    ]
  },
  {
    n: 2,
    titulo: 'Un zigzag en la ladera',
    cartel: 'Zigzag (trazo aproximado)',
    antes: { fecha: '6 nov 2023', imagen: 'img/cambios/c2_antes.webp' },
    despues: { fecha: '10 nov 2026', imagen: 'img/cambios/c2_despues.webp' },
    seVe: 'Unos 600 metros. Se marcó entre noviembre de 2024 y agosto de 2025, sobre una [[traza débil]].',
    documento: {
      texto: 'Ahí caen dos pozos del [[pedido de 2025]]. El mapa 3.3 lo dibuja como camino existente.',
      fuentes: ['[[pedido de 2025]] (lista de pozos)', '[[informe de 2026]], mapa 3.3']
    },
    falta: 'Si se abrió de nuevo o se arregló.',
    comoLoSabemos: [
      SATELITE,
      'Antes: 6 de noviembre de 2023. Después: 10 de noviembre de 2026.',
      ENTRE_FECHAS, TRAZO, ANGOSTO, COPERNICUS
    ]
  },
  {
    n: 3,
    titulo: 'Un tramo hasta un pozo',
    cartel: 'Tramo nuevo (trazo aproximado)',
    antes: { fecha: '20 nov 2025', imagen: 'img/cambios/c3_antes.webp' },
    despues: { fecha: '10 nov 2026', imagen: 'img/cambios/c3_despues.webp' },
    seVe: 'Unos 170 metros. Aparece entre noviembre de 2025 y mayo de 2026.',
    documento: {
      texto: 'Termina en un pozo del [[pedido de 2025]]. El mapa 3.3 dibuja una parte como existente.',
      fuentes: ['[[pedido de 2025]] (lista de pozos)', '[[informe de 2026]], mapa 3.3']
    },
    falta: 'Qué parte existía.',
    comoLoSabemos: [
      SATELITE,
      'Antes: 20 de noviembre de 2025. Después: 10 de noviembre de 2026.',
      ENTRE_FECHAS, TRAZO, ANGOSTO, COPERNICUS
    ]
  },
  {
    n: 4,
    titulo: 'Una [[explanada]] que creció',
    cartel: 'Explanada (recuadro, no contorno)',
    antes: { fecha: '6 nov 2023', imagen: 'img/cambios/c4_antes.webp' },
    despues: { fecha: '20 nov 2026', imagen: 'img/cambios/c4_despues.webp' },
    seVe: 'Había un claro chico. Creció entre agosto y noviembre de 2026.',
    documento: {
      texto: 'Ahí hay dos pozos del [[pedido de 2025]] y uno del programa nuevo.',
      fuentes: ['[[pedido de 2025]] (lista de pozos)', '[[informe de 2026]] (programa nuevo)']
    },
    falta: 'Qué tamaño estaba autorizado.',
    comoLoSabemos: [
      SATELITE,
      'Antes: 6 de noviembre de 2023. Después: 20 de noviembre de 2026.',
      ENTRE_FECHAS,
      'El recuadro del mapa marca el lugar, no el borde de la explanada. No sirve para medir su tamaño.',
      'Nadie lo verificó todavía en el terreno.',
      COPERNICUS
    ]
  },
  {
    n: 5,
    titulo: 'El campamento Río Blanco',
    cartel: 'Campamento (contorno aproximado)',
    antes: { fecha: '6 nov 2023', imagen: 'img/cambios/c5_antes.webp' },
    despues: { fecha: '10 nov 2026', imagen: 'img/cambios/c5_despues.webp' },
    seVe: 'Fue creciendo desde 2024.',
    documento: {
      texto: 'En su [[pedido de 2025]], la empresa anota la «instalación de Campamento Río Blanco» entre sus licitaciones.',
      fuentes: ['[[pedido de 2025]], hoja 32']
    },
    falta: 'Qué tamaño se autorizó y con qué resolución.',
    comoLoSabemos: [
      SATELITE,
      'Antes: 6 de noviembre de 2023. Después: 10 de noviembre de 2026.',
      'El contorno del mapa es aproximado. No sirve para medir su tamaño.',
      'Nadie lo verificó todavía en el terreno.',
      COPERNICUS
    ]
  },
  {
    n: 6,
    titulo: 'Huellas en Campo Río Blanco',
    cartel: 'Huellas nuevas (trazo aproximado)',
    antes: { fecha: '6 nov 2023', imagen: 'img/cambios/c6_antes.webp' },
    despues: { fecha: '10 nov 2026', imagen: 'img/cambios/c6_despues.webp' },
    seVe: 'Unos 4 kilómetros. Aparecen entre noviembre de 2023 y noviembre de 2024.',
    documento: {
      texto: 'Una parte figura como camino existente en el mapa 3.7. La [[resolución]] 418 de 2024 aprobó «accesos y limpieza de huellas existentes en 8000 m» en Río Blanco y Melcho. Es decir, caminos que ya estaban.',
      fuentes: ['[[informe de 2026]], mapa 3.7', 'Resolución 418 de 2024']
    },
    falta: 'Si son las mismas.',
    comoLoSabemos: [
      SATELITE,
      'Antes: 6 de noviembre de 2023. Después: 10 de noviembre de 2026.',
      ENTRE_FECHAS,
      'Son huellas finas: en la foto se ven muy tenues. Mirá con el trazo apagado y acercá el mapa.',
      TRAZO, ANGOSTO, COPERNICUS
    ]
  }
];

// Tarjetas de «¿Coincide con lo que dijeron?»
// etiqueta: 'no' (No coincide), 'parte' (Coincide en parte), 'si' (Coincide), 'falta' (Falta el papel) o null (sin etiqueta)
// cambio: la ficha que abre «Ver el cambio». sinSatelite: true muestra «Esto no se ve desde el satélite».
const AGUA_ACLARACION = 'Esto lo dice el informe de la empresa. El satélite no lo puede medir.';
const TARJETAS_TOTAL = 5;
const TARJETAS = [
  {
    n: 1,
    titulo: 'Caminos nuevos',
    etiqueta: 'no',
    dijeron: { texto: '«No se realizarán nuevas aperturas de caminos ni de plataformas».', fuente: '[[pedido de 2025]], hoja 31' },
    seVe: 'En noviembre de 2026 hay una [[huella]] nueva al norte.',
    cambio: 1,
    falta: 'El mismo documento nombra en otra parte la «apertura» de caminos internos (hoja 19). Falta leer la [[resolución]] 478 de 2025, que es la que aprueba.',
    pregunta: '¿Qué resolución autoriza esta huella? ¿Nos muestran el plano?'
  },
  {
    n: 2,
    titulo: 'Fechas',
    etiqueta: 'falta',
    dijeron: { texto: 'Los caminos para perforar en Agua Rica empiezan en marzo de 2027.', fuente: '[[informe de 2026]], hoja 323 (cronograma)' },
    seVe: 'La [[huella]] del norte ya se veía en noviembre de 2026.',
    cambio: 1,
    falta: 'Puede ser de un permiso anterior.',
    pregunta: '¿De qué programa es este trabajo?'
  },
  {
    n: 3,
    titulo: 'Agua del río Minas',
    etiqueta: null, // es un pedido, no algo que se vea
    dijeron: { texto: 'Tienen permiso para 250 m³ por día. Dicen que hay que pedir 1.200. En diciembre sería el 33 % del [[caudal]] promedio de ese mes.', fuente: '[[informe de 2026]], hojas 336 y 337' },
    seVe: null,
    sinSatelite: true,
    falta: 'Cuánto sería en un año seco.',
    aclaracion: AGUA_ACLARACION,
    pregunta: '¿Cuánta agua queda para el río en un año seco?'
  },
  {
    n: 4,
    titulo: 'Calidad del agua',
    etiqueta: null,
    dijeron: { texto: 'El río Minas tiene un [[pH]] promedio de 3,1. En otra parte dice «cercano a 3,5». En toda la cuenca, el plomo y el uranio pasaron el [[nivel guía]] en el 21 % de las muestras.', fuente: '[[informe de 2026]], hojas 159 y 163' },
    seVe: null,
    sinSatelite: true,
    falta: 'La empresa dice que probablemente se debe a la descomposición de sulfuros, que son minerales de la zona. Para saberlo hacen falta datos de antes de las obras, aguas arriba y aguas abajo.',
    aclaracion: AGUA_ACLARACION,
    pregunta: '¿Nos dan todas las mediciones, con fecha y lugar?'
  },
  {
    n: 5,
    titulo: 'Pozos para el túnel',
    etiqueta: 'parte',
    dijeron: { texto: '«La modificación de pozos y su método de perforación no implican la construcción de accesos o plataformas».', fuente: '[[resolución]] 1000 de 2024, hoja 2' },
    seVe: 'La [[huella]] empieza en el pozo ART23-03. La punta oeste ya tenía una [[traza débil]]. Los 650 metros del este no tenían marca y se abrieron en noviembre de 2026.',
    cambio: 1,
    falta: 'La perforación estaba prevista hasta julio de 2025. No sabemos si la huella es para este pozo o para otra obra.',
    pregunta: '¿Para qué se abrió el tramo nuevo que sale del pozo ART23-03?'
  }
];
