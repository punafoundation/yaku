// PUNTOS DE EJEMPLO. Son inventados, solo para mostrar cómo se ve una ficha.
// Los datos reales vendrán de KoboToolbox o Mapeo, y solo los que la comunidad apruebe.
// tipo: 'agua', 'vega' u 'obra'
const PUNTOS_EJEMPLO = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [-65.80, -23.42] },
      properties: {
        ejemplo: true,
        tipo: 'agua',
        titulo: 'Pozo de agua (ejemplo)',
        fecha: '12/10/2026',
        dato: 'Conductividad: 1.250 µS/cm',
        explica: 'La conductividad mide cuánta sal tiene el agua. Si sube con los meses, el agua se está salinizando.',
        monitor: 'Monitor/a comunitario/a'
      }
    },
    {
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [-65.74, -23.30] },
      properties: {
        ejemplo: true,
        tipo: 'agua',
        titulo: 'Nivel de pozo (ejemplo)',
        fecha: '12/10/2026',
        dato: 'El agua está a 4,2 m de profundidad',
        explica: 'Si cada vez hay que bajar más para llegar al agua, la napa está bajando.',
        monitor: 'Monitor/a comunitario/a'
      }
    },
    {
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [-65.70, -23.20] },
      properties: {
        ejemplo: true,
        tipo: 'vega',
        titulo: 'Vega (ejemplo)',
        fecha: '05/10/2026',
        dato: 'Pasto seco en la mitad de la vega',
        explica: 'Observación a simple vista. Se puede comparar con la capa "Verdor del pasto".',
        monitor: 'Monitor/a comunitario/a'
      }
    },
    {
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [-65.98, -23.58] },
      properties: {
        ejemplo: true,
        tipo: 'obra',
        titulo: 'Máquinas en el salar (ejemplo)',
        fecha: '20/09/2026',
        dato: 'Dos camiones y una perforadora',
        explica: 'Observación con foto. Se puede revisar en la imagen del satélite si aparece un camino o una pileta nueva.',
        monitor: 'Monitor/a comunitario/a'
      }
    }
  ]
};
