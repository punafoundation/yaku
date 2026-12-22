// =====================================================================
// CAPA «AMBIENTE PERIGLACIAL PROBABLE» (pedido de Victoria, 20/12/2026)
// La usan los dos territorios: cada uno trae sus números en datos/periglacial.js (PERIGLACIAL).
// Los datos se generan con herramientas/bajar_periglacial.py, procesar_periglacial.py y capa_periglacial.py.
// =====================================================================

function capaPeriglacial(P, grupo, conAguaRica) {
  const n = (x) => Math.round(x).toLocaleString('es-AR');
  const c = (x) => x.toLocaleString('es-AR', { maximumFractionDigits: 1 });
  const c1 = (x) => x.toLocaleString('es-AR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const res = `${P.res_m} metros`;
  const corte = c(P.corte_posible);
  const K = P.calibracion;
  return {
    id: 'periglacial',
    grupo,
    nombre: 'Ambiente periglacial probable',
    frase: 'Estimado por temperatura, no relevado',
    nivel: 2,
    borrador: true, // publicada como borrador (Victoria, 21/12/2026)
    imagen: { plantilla: P.imagen, limites: P.limites },
    opacidad: 0.75,
    // Las manchas son finas: con el mapa alejado se pierden. El contorno marca dónde están.
    contorno: P.contorno ? { datos: P.contorno, color: '#0b3d73' } : null,
    // Debajo del punto: arriba suelen ir los carteles de lagunas y vertientes («Agua en el cerro»)
    cartel: { lugar: P.cartel, texto: 'Ambiente periglacial probable (estimado por temperatura, no relevado)', ancla: 'top',
      noCon: ['vegas_cerro', 'lagunas_cerro', 'vertientes_cerro'] }, // en «Agua en el cerro» hay muchos carteles: va la leyenda
    clicImagen: {
      [P.colores.muy]: 'Muy probable: la temperatura media del año estimada acá es menor a 0 °C.',
      [P.colores.posible]: `Posible: la temperatura media del año estimada acá está entre 0 y ${corte} °C.`
    },
    leyenda: { colores: [['#1f62a8', 'Muy probable (menos de 0 °C)'], ['#8cc8eb', `Posible (de 0 a ${corte} °C)`]] },
    info: {
      cartel: 'Ambiente periglacial probable (estimado por temperatura, no relevado)',
      seVe: 'Zonas donde la temperatura media del suelo, medida por satélite, es lo bastante baja para que haya suelo congelado.'
        + ` Muy probable: unas ${n(P.ha_muy_probable)} hectáreas. Posible: unas ${n(P.ha_posible)} hectáreas.`
        + (conAguaRica ? ` Dentro del perímetro de Agua Rica: unas ${n(P.perimetro_ha_muy_probable)} hectáreas muy probables y ${n(P.perimetro_ha_posible)} posibles.` : ''),
      papeles: 'La Ley de Glaciares (Ley 26.639, modificada por la Ley 27.804 de 2026) define el ambiente periglacial de alta montaña como «el área con suelos congelados que actúa como regulador del recurso hídrico». El Inventario Nacional de Glaciares releva los glaciares de escombros, pero no todo el ambiente periglacial.',
      falta: 'El satélite mide la temperatura de la superficie, no el hielo bajo tierra. Esto es una estimación: se confirma en el terreno.',
      leer: 'Celeste oscuro: muy probable. Celeste claro: posible. Con el mapa alejado, una línea azul rodea las zonas: acercate para ver los colores. Encima van los glaciares de escombros del inventario. Tocá una zona celeste para ver qué dice ese lugar.',
      comoLoSabemos: [
        `Temperatura de la superficie: Landsat 8 y 9 (USGS/NASA), ${n(P.escenas)} pasadas de 2023 a 2026 con poca nube, de las cuatro estaciones, a ${res} por punto. Se sacaron los puntos con nubes o nieve.`,
        `Landsat pasa a media mañana y mide unos ${c(P.landsat_menos_modis)} °C más que el promedio del día. Se corrigió con MODIS (satélites Terra y Aqua, de día y de noche, 1 km): queda la media del año con el detalle de Landsat.`,
        `Orientación: las laderas que miran al sur salen más frías y las que miran al norte, más cálidas (unos ${c(P.orient_norte - P.orient_sur)} °C de diferencia en promedio, a igual altura). Se sacó la diferencia entre este y oeste, que viene de la hora en que pasa el satélite.`,
        `Muy probable: menos de 0 °C de media en el año. Posible: de 0 a ${corte} °C. No se pintan zonas planas bajas, salares ni lagunas.`,
        `Por qué hasta ${corte} °C: el satélite mide la superficie de las piedras. Debajo de los bloques de un glaciar de escombros el aire frío queda atrapado y el suelo es más frío que la superficie (Harris y Pedersen, 1998). Por eso hay glaciares de escombros donde el satélite marca algunos grados sobre cero.`,
        `Cómo se eligió el número: en Andalgalá, ${c1(K['corte_calibrado_en_andalgala_°C'])} °C deja adentro a 3 de cada 4 glaciares de escombros del inventario. Probado sin tocarlo en Salinas Grandes, acertó el ${c(K['probado_en_salinas_%'])} %. Al revés: en Salinas Grandes el número es ${c1(K['corte_calibrado_en_salinas_°C'])} °C, y probado en Andalgalá acertó el ${c(K['probado_en_andalgala_%'])} %. Se usa el promedio de los dos: ${corte} °C, en los dos territorios.`,
        `Comprobación: de los ${n(P.glaciares_total)} glaciares de escombros del inventario en esta zona, el ${c(P.glaciares_pct_muy)} % cae en «Muy probable» y el ${c(P.glaciares_pct_posible)} % en «Posible».`,
        `Comparación: el mapa de temperatura del suelo de los Andes de ESA GlobPermafrost (Obu y otros, 2019, 1 km, CC BY 4.0) da un dibujo parecido (${P.globpermafrost_correlacion.toLocaleString('es-AR')} sobre 1).`,
        'Altura y pendiente: Copernicus DEM. Procesado por Fundación Puna.'
      ],
      fuente: 'Landsat 8 y 9 Colección 2 Nivel 2 (USGS/NASA); MODIS MOD11A2 y MYD11A2 (NASA); Copernicus DEM (ESA); ESA GlobPermafrost, Obu y otros (2019), doi:10.1594/PANGAEA.905512, CC BY 4.0. Harris, S. A. y Pedersen, D. E. (1998), Thermal regimes beneath coarse blocky materials, Permafrost and Periglacial Processes 9: 107–120.'
    }
  };
}
