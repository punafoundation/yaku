// =====================================================================
// OBSERVATORIO: ANDALGALÁ (CATAMARCA) — BORRADOR
// Primera versión: límite de las cuencas, ríos y glaciares oficiales.
// Los cambios en el cerro (2023–2026) se suman cuando el equipo los apruebe.
// Campos: ver observatorio.js de la raíz.
// =====================================================================

window.OBSERVATORIO = {
  id: 'andalgala',
  raiz: '../',
  // Las dos cuencas del inventario de glaciares (río Andalgalá y río Santa María)
  zona: [-67.37, -28.65, -65.69, -26.01],
  region: [-68.6, -29.6, -64.4, -25.0],
  lugares: {
    // Centro del área de las obras proyectadas en el informe de impacto ambiental (IIA), sin los puntos
    proyecto: [-66.35, -27.277],
    // Centro de los glaciares de la subcuenca del río Andalgalá (inventario actualizado)
    glaciares: [-66.22, -27.344],
    ciudad: [-66.317, -27.583]
  },
  inicio: { capas: ['cuencas', 'rios'], año: 2026 },
  // A REVISAR POR EL EQUIPO JURÍDICO (propuesta de texto neutro, 17/12/2026)
  textoProteccionGlaciares: 'La Ley de Glaciares (26.639) fue modificada por la Ley 27.804 (Boletín Oficial del 24/04/2026). Para saber qué protege hoy, hay que consultar el texto vigente.'
};
