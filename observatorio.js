// =====================================================================
// OBSERVATORIO: SALINAS GRANDES Y LAGUNA DE GUAYATAYOC
// Datos generales de esta cuenca. Cada cuenca tiene uno (ver andalgala/observatorio.js).
//   id       el mismo de observatorios.js
//   raiz     cómo se llega desde esta página a la raíz del sitio ('' acá; '../' en una carpeta)
//   zona     la cuenca completa [oeste, sur, este, norte] (límite de HydroSHEDS en datos/cuenca.js)
//   region   hasta dónde deja moverse el mapa: toda Jujuy (glaciares y catastro minero)
//   lugares  centros de los lugares que usan las preguntas y el recorrido (además de datos/hallazgos.js)
//   inicio   capas prendidas y año al abrir
// =====================================================================

window.OBSERVATORIO = {
  id: 'salinas-grandes',
  raiz: '',
  zona: [-66.7, -24.6, -65.25, -22.2],
  region: [-67.25, -24.65, -64.15, -21.75],
  lugares: {},
  inicio: { capas: ['sentinel', 'agua_cambio', 'cuenca'], año: 2025 }
};
