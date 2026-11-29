// Opciones de la postulación: las usa el formulario público y la bandeja de revisión.
export const EXPERIENCIA = [['sin_experiencia', 'Sin experiencia'], ['menos_1', 'Menos de 1 año'], ['1_3', '1 a 3 años'], ['mas_3', 'Más de 3 años']]
export const DISPONIBILIDAD = [['hasta_5', 'Hasta 5 horas'], ['5_10', '5 a 10 horas'], ['10_20', '10 a 20 horas'], ['mas_20', 'Más de 20 horas']]
export const etiqueta = (opciones, valor) => opciones.find(([v]) => v === valor)?.[1] || 'No indicado'
