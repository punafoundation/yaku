// =====================================================================
// PASO 1 (PANORAMA) Y PASO 5 (ALUMBRERA) · Andalgalá
// Generado el 20/12/2026 con herramientas/procesar_panorama_andalgala.py y detalle_panorama_andalgala.py.
// Las imágenes van en img/panorama/ e img/alumbrera/ (WebP, 150 kB o menos cada una).
// Los puntos de «perimetro», «caja» y «cajas» están en píxeles de la imagen (para dibujar encima).
// =====================================================================

// Perímetro del Grupo Minero Agua Rica: plano de mensura (expediente 271 M/08), digitalizado por
// Fundación Puna. 16.867 ha, igual que la resolución 1000/2024, hoja 2.
const PERIMETRO_AGUA_RICA = { type: 'FeatureCollection', features: [{ type: 'Feature', properties: { nombre: 'Grupo Minero Agua Rica', ha: 16867 }, geometry: {"type": "Polygon", "coordinates": [[[-66.35938, -27.28527], [-66.30639, -27.28539], [-66.30637, -27.27637], [-66.28617, -27.27641], [-66.28621, -27.29446], [-66.28365, -27.29446], [-66.28376, -27.33959], [-66.24088, -27.33965], [-66.24092, -27.35894], [-66.24743, -27.35893], [-66.24753, -27.40405], [-66.24101, -27.40406], [-66.24107, -27.4299], [-66.34219, -27.4297], [-66.34224, -27.44775], [-66.36247, -27.4477], [-66.36244, -27.43867], [-66.35233, -27.4387], [-66.35227, -27.42065], [-66.36238, -27.42062], [-66.36233, -27.40257], [-66.35221, -27.4026], [-66.35217, -27.38749], [-66.36754, -27.38745], [-66.36731, -27.31526], [-66.35948, -27.31528], [-66.35938, -27.28527]]]} }] };

const PANORAMA = {
  ancho: 1002, alto: 1424,
  antes: { imagen: 'img/panorama/antes.webp', fecha: '16 oct 1987', año: '1987', satelite: 'Landsat 5' },
  despues: { imagen: 'img/panorama/despues.webp', fecha: '20 nov 2026', año: '2026', satelite: 'Landsat 9' },
  perimetro: '137.3,146.3 487.1,146.3 487.1,79.6 620.4,79.6 620.4,213 637.3,213 637.3,546.3 920.3,546.2 920.3,688.7 877.3,688.7 877.3,1022 920.3,1022 920.3,1212.9 253.7,1213 253.7,1346.3 120.4,1346.3 120.4,1279.6 187.1,1279.6 187.1,1146.3 120.4,1146.3 120.4,1013 187.1,1013 187.1,901.4 85.7,901.4 85.7,368 137.3,368 137.3,146.3',
  // «Hoy en detalle»: Sentinel-2 a 10 m de la zona central, donde están las obras
  detalle: { imagen: 'img/panorama/detalle.webp', fecha: '20 nov 2026', caja: '443.7,485.6 762.3,484.8 763.3,937.7 444.8,938.4' }
};

const ALUMBRERA = {
  ancho: 930, alto: 820,
  antes: { imagen: 'img/alumbrera/antes.webp', fecha: '16 oct 1987', año: '1987', satelite: 'Landsat 5' },
  despues: { imagen: 'img/alumbrera/despues.webp', fecha: '20 nov 2026', año: '2026', satelite: 'Landsat 9' },
  // Recuadros (sin relleno) con su cartel. El del tajo está marcado mirando la imagen: es aproximado.
  // El dique de colas rodea el punto del registro de diques de Glencore (27°19'55"S, 66°33'50"O).
  cajas: [
    { texto: 'Tajo (ubicación aproximada)', puntos: '259.8,284.9 398.3,284.2 399.1,454.2 260.6,454.8' },
    { texto: 'Dique de colas', puntos: '510.1,195.1 741.1,194 742.5,511.7 511.6,512.7' }
  ],
  // Rectángulo de la imagen en el mapa (oeste, sur, este, norte)
  limites: [[-66.66, -27.39], [-66.52, -27.28]]
};
