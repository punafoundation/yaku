// =====================================================================
// RECORRIDO GUIADO · ANDALGALÁ (borrador)
// Mismo formato que recorrido.js de la raíz.
// =====================================================================

const RECORRIDO = [
  {
    titulo: 'Andalgalá y sus cuencas',
    texto: () => `La zona de Agua Rica, en el Aconquija, está justo sobre una divisoria de aguas. Lo que cae al sur baja hacia la ciudad de Andalgalá y el Salar de Pipanaco. Lo que cae al norte va hacia Campo del Arenal y el río Santa María.`,
    lugar: 'cuenca',
    capas: ['cuencas', 'rios']
  },
  {
    titulo: 'El camino del agua',
    texto: 'Las líneas celestes son los cauces, calculados con el relieve. Del cerro baja el río Minas, que se junta con el Candado; el Candado y el Blanco forman el río Andalgalá. Esta capa es provisoria: falta la oficial del Instituto Geográfico Nacional.',
    lugar: 'proyecto',
    zoom: 10,
    capas: ['cuencas', 'rios']
  },
  {
    titulo: 'Los glaciares del Aconquija',
    texto: () => `En la subcuenca del río Andalgalá hay ${RES_GLACIARES.ing2.andalgala.cantidad} glaciares de escombros según el inventario en línea, consultado el ${GLACIARES_ANDALGALA.fecha.split('-').reverse().join('/')}; el informe de 2018 contaba 26. Son hielo cubierto de roca que guarda agua y la suelta de a poco en la época seca. Tocá uno para ver su ficha.`,
    lugar: 'glaciares',
    zoom: 12,
    capas: ['glaciares_ing2', 'cuencas', 'rios']
  }
];
