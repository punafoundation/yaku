// =====================================================================
// DATOS PÚBLICOS DE LOS PROYECTOS DE LITIO (para la ficha de piletas de Yaku)
// Este archivo se edita a mano. Cada número lleva su fuente.
// Las superficies de piletas NO están acá: las mide Yaku (datos/piletas.js).
// Revisado: 25/11/2026.
// =====================================================================

const PROYECTOS_LITIO = {
  cauchari: {
    nombre: 'Cauchari–Olaroz',
    empresa: 'Minera Exar (Ganfeng, Lithium Argentina y JEMSE)',
    // Producción informada por la empresa, toneladas de carbonato de litio por año calendario
    produccion: { 2023: 6000, 2024: 25400, 2025: 34100 },
    produccionVerificada: { 2023: true, 2024: true, 2025: true },
    capacidad: 40000,                // t/año declaradas
    litioSalmuera: [580, 607],       // mg de litio por litro de salmuera (reservas, informe técnico 2025–2026)
    recuperacion: [0.537, 0.63],     // parte del litio bombeado que termina en el producto (diseño 53,7 %; 2025: 63 %)
    evaporacion: 2.285,              // metros por año (criterio de diseño: 6,26 mm por día)
    piletasDeclaradas: 1200,         // hectáreas para 40.000 t/año, incluida la cosecha de sal
    aguaDulce: [70, 80],             // litros por segundo de agua dulce que usa hoy (informe técnico 2026)
    litioFinal: [6500, 7500],        // mg/L en las últimas piletas: NO publicado para Cauchari–Olaroz; se usa el de Olaroz (mismo salar, mismo proceso)
    cantidadPiletas: 28,             // 16 de preconcentración, 6 de halita, 2 de silvinita, 2 de control y 2 de litio (informe técnico 2025, sección 17.3)
    fuentes: [
      'Producción: Lithium Argentina, resultados 2023, 2024 y 2025 (comunicados oficiales; 2025: enero y marzo de 2026).',
      'Salmuera, recuperación, evaporación, piletas y agua dulce: informes técnicos NI 43-101 de Cauchari–Olaroz (enero de 2025 y 2026).'
    ]
  },
  olaroz: {
    nombre: 'Olaroz',
    empresa: 'Sales de Jujuy (antes Orocobre y Allkem; luego Arcadium Lithium; hoy Rio Tinto, con JEMSE)',
    produccion: { 2021: 12977, 2022: 13959, 2023: 17700 },
    produccionVerificada: { 2021: false, 2022: false, 2023: false },
    capacidad: 42500,                // t/año: etapa 1 (17.500) + etapa 2 (25.000)
    litioSalmuera: [650, 650],       // mg/L que se bombea de los pozos (Allkem, informe técnico SEC de Olaroz, 2023, sección 1.4.1)
    litioFinal: [6500, 7500],        // mg/L al salir de las últimas piletas, según la estación (mismo informe, sección 1.4.1)
    recuperacion: null,
    evaporacion: 2.285,              // se usa el valor de Cauchari–Olaroz (piletas vecinas, mismo clima)
    piletasDeclaradas: null,
    aguaDulce: null,                 // no encontrado
    fuentes: [
      'Producción 2021–2023: informes de Allkem y Lithium Argentina (cifras aproximadas, a verificar con el informe anual). Desde 2024 la empresa no publica la producción de Olaroz por separado.',
      'Capacidad: informe anual de Arcadium Lithium (10-K 2024).',
      'Litio en la salmuera (650 mg/L al entrar y 6.500 a 7.500 mg/L al salir de las piletas): Allkem, SEC Technical Report Summary, Olaroz Lithium Facility, agosto de 2023, sección 1.4.1.'
    ]
  }
};

// Profundidad de la salmuera en las piletas. Ninguna de las dos empresas la publica en sus informes técnicos
// (revisados: estudio de factibilidad de Cauchari–Olaroz 2020 y su informe técnico de enero de 2025).
// Solo dicen que las piletas tienen fondo plano y "poca profundidad de salmuera" para que evapore mejor.
// Un estudio de piletas parecidas en el Salar de Atacama (Chile) dice que suelen tener menos de 1 metro.
// Yaku usa un rango de 0,5 a 1 metro: es un SUPUESTO, no una medición. Se puede pedir el dato real con la Ley 27.275.
const PROFUNDIDAD_PILETAS = {
  metros: [0.5, 1],
  fuente: 'Supuesto de Yaku. Las empresas no publican la profundidad. Estudio de piletas del Salar de Atacama: "Modeling of an Ideal Solar Evaporation Pond for Lithium Extraction from Brines", revista Minerals, 2025 (menos de 1 metro).'
};
