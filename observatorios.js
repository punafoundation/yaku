// =====================================================================
// CUENCAS DE YAKU (lista para el buscador)
// Cada cuenca tiene su propia página: la de Salinas Grandes en la raíz y cada otra en su carpeta.
// Para sumar una cuenca: copiá la carpeta andalgala/, cambiale los datos y agregá un bloque acá.
// No hace falta tocar app.js.
//
// Campos:
//   id            nombre corto sin espacios ni tildes (el mismo de su observatorio.js)
//   nombre        nombre completo, como se lee en el botón
//   corto         nombre corto para la barra de arriba del celular
//   donde         provincias
//   carpeta       dónde está su página, desde la raíz del sitio ('' = la raíz)
//   estado        'publicado' o 'borrador'. Un borrador se ve solo en la vista previa
//                 (compu propia o enlace con ?borrador=1) hasta que el equipo lo apruebe.
//   otrosNombres  lugares y nombres con los que se la puede buscar. Solo nombres públicos:
//                 nunca sitios sagrados, arqueológicos, ojos de agua ni lugares que una comunidad no autorizó.
// =====================================================================

const OBSERVATORIOS = [
  {
    id: 'salinas-grandes',
    nombre: 'Salinas Grandes y Laguna de Guayatayoc',
    corto: 'Salinas Grandes',
    donde: 'Jujuy y Salta',
    carpeta: '',
    estado: 'publicado',
    otrosNombres: ['Salinas Grandes', 'Laguna de Guayatayoc', 'Guayatayoc', 'Jujuy', 'Salta', 'Puna']
  },
  {
    id: 'andalgala',
    nombre: 'Andalgalá',
    corto: 'Andalgalá',
    donde: 'Catamarca',
    carpeta: 'andalgala/',
    estado: 'publicado', // publicado a pedido de Victoria, 20/12/2026
    otrosNombres: ['Catamarca', 'Agua Rica', 'Aconquija', 'Río Minas', 'Río Candado']
  }
];
