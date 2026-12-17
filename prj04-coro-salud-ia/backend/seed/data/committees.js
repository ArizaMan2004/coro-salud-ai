/**
 * Comités de salud y jornadas de DEMOSTRACIÓN. Los comités usan el canal REGISTRO
 * (los avisos quedan en la bandeja sin salir del servidor). Para avisos reales, la
 * administración agrega contactos de Telegram, correo o webhook desde la consola.
 */
export const COMMITTEES = [
  { name: 'Comité de Salud Santa Ana (demo)', parishes: ['SANTA_ANA'] },
  { name: 'Comité de Salud San Antonio (demo)', parishes: ['SAN_ANTONIO'] },
  { name: 'Comité de Salud San Gabriel y Guzmán Guillermo (demo)', parishes: ['SAN_GABRIEL', 'GUZMAN_GUILLERMO'] },
  { name: 'Comité de Salud La Vela de Coro (demo)', parishes: ['LA_VELA_DE_CORO'] },
].map((c) => ({ ...c, contacts: [{ channel: 'REGISTRO', target: 'bandeja', label: 'Registro interno' }] }));

/** Jornadas relativas a "hoy" (días desde hoy, hora local de Venezuela). */
export const CAMPAIGNS = [
  {
    type: 'VACUNACION',
    title: 'Vacunación antigripal y refuerzo de toxoide tetánico',
    description: 'Jornada abierta para niños, adultos mayores y personas con enfermedades crónicas.',
    center: 'SAN-ANA',
    parishes: ['SANTA_ANA', 'SAN_GABRIEL'],
    inDays: 2,
    from: '08:00',
    to: '12:00',
    targetGroup: 'Niños, adultos mayores y personas con enfermedades crónicas',
  },
  {
    type: 'CONTROL_PRENATAL',
    title: 'Jornada de control prenatal',
    description: 'Consulta de control para embarazadas; lleva tu carnet prenatal si lo tienes.',
    center: 'LA-VELA',
    parishes: ['LA_VELA_DE_CORO'],
    inDays: 4,
    from: '08:00',
    to: '14:00',
    targetGroup: 'Embarazadas',
  },
];
