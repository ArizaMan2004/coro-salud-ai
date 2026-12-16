import 'reflect-metadata';
import { config } from 'dotenv';
import { connect, disconnect, model } from 'mongoose';
import { createEmbedding } from '../health';
import { Facility, FacilitySchema, Protocol, ProtocolSchema, Supply, SupplySchema } from '../schemas';

config({ path: '../../.env.development.local' });
config({ path: '.env' });

interface FacilitySeed {
  code: string;
  name: string;
  parish: string;
  type: string;
  coordinates: [number, number];
  address: string;
  openingHours: string[];
  onCall: { active: boolean; schedule: string; specialties: string[]; phone?: string };
  services: string[];
  emergencyCenter: boolean;
  dataQuality: 'verified' | 'unverified';
  locationPrecision: 'verified' | 'approximate';
  contact?: string;
  phone?: string;
}

const facilities: FacilitySeed[] = [
  {
    code: 'HUVG',
    name: 'Hospital Universitario Dr. Alfredo Van Grieken',
    parish: 'San Antonio',
    type: 'hospital',
    coordinates: [-69.6768, 11.4139],
    address: 'Avenida Rómulo Gallegos, Coro, estado Falcón',
    openingHours: ['Emergencia: 24 horas, todos los días', 'Consulta externa: Lun-Vie 07:00-16:00'],
    onCall: {
      active: true,
      schedule: '24 horas, todos los días',
      specialties: ['Emergencia', 'Medicina interna', 'Pediatría', 'Cirugía', 'Obstetricia', 'Traumatología'],
      phone: '911 / 171',
    },
    services: ['Emergencia', 'Hospitalización', 'Laboratorio', 'Imágenes', 'Quirófano', 'Obstetricia', 'Pediatría'],
    emergencyCenter: true,
    dataQuality: 'verified',
    locationPrecision: 'approximate',
    contact: 'Centro de referencia para emergencias. Confirma disponibilidad por los canales oficiales.',
    phone: '911 / 171',
  },
  {
    code: 'SAN-ANA',
    name: 'Ambulatorio Urbano Tipo II Santa Ana',
    parish: 'Santa Ana',
    type: 'II',
    coordinates: [-69.6902, 11.4105],
    address: 'Sector Santa Ana, Coro, estado Falcón',
    openingHours: ['Lun-Dom 08:00-20:00'],
    onCall: {
      active: true,
      schedule: 'Lun-Dom 08:00-20:00',
      specialties: ['Medicina general', 'Pediatría', 'Control prenatal'],
      phone: '911 / 171',
    },
    services: ['Consulta general', 'Pediatría', 'Control prenatal', 'Vacunación', 'Curaciones'],
    emergencyCenter: false,
    dataQuality: 'unverified',
    locationPrecision: 'approximate',
    contact: 'Horario y guardia sujetos a confirmación con el centro.',
  },
  {
    code: 'SAN-ANT',
    name: 'Ambulatorio Urbano Tipo II San Antonio',
    parish: 'San Antonio',
    type: 'II',
    coordinates: [-69.6608, 11.4152],
    address: 'Sector San Antonio, Coro, estado Falcón',
    openingHours: ['Lun-Dom 08:00-18:00'],
    onCall: {
      active: true,
      schedule: 'Lun-Dom 08:00-18:00',
      specialties: ['Medicina general', 'Control prenatal'],
      phone: '911 / 171',
    },
    services: ['Consulta general', 'Control prenatal', 'Vacunación', 'Laboratorio básico'],
    emergencyCenter: false,
    dataQuality: 'unverified',
    locationPrecision: 'approximate',
    contact: 'Horario y guardia sujetos a confirmación con el centro.',
  },
  {
    code: 'SAN-GAB',
    name: 'Ambulatorio Urbano Tipo I San Gabriel',
    parish: 'San Gabriel',
    type: 'I',
    coordinates: [-69.6601, 11.3912],
    address: 'Sector San Gabriel, Coro, estado Falcón',
    openingHours: ['Lun-Vie 08:00-16:00'],
    onCall: {
      active: true,
      schedule: 'Lun-Vie 08:00-16:00',
      specialties: ['Medicina general'],
      phone: '911 / 171',
    },
    services: ['Consulta general', 'Vacunación', 'Curaciones'],
    emergencyCenter: false,
    dataQuality: 'unverified',
    locationPrecision: 'approximate',
    contact: 'Horario y guardia sujetos a confirmación con el centro.',
  },
  {
    code: 'GUZ-GUI',
    name: 'Ambulatorio Urbano Tipo I Guzmán Guillermo',
    parish: 'Guzmán Guillermo',
    type: 'I',
    coordinates: [-69.6895, 11.3908],
    address: 'Sector Guzmán Guillermo, Coro, estado Falcón',
    openingHours: ['Lun-Sáb 08:00-12:00'],
    onCall: {
      active: true,
      schedule: 'Lun-Sáb 08:00-12:00',
      specialties: ['Medicina general'],
      phone: '911 / 171',
    },
    services: ['Consulta general', 'Vacunación', 'Educación para la salud'],
    emergencyCenter: false,
    dataQuality: 'unverified',
    locationPrecision: 'approximate',
    contact: 'Horario y guardia sujetos a confirmación con el centro.',
  },
  {
    code: 'LA-VELA',
    name: 'Ambulatorio Rural Tipo II La Vela',
    parish: 'Municipio Colina',
    type: 'II',
    coordinates: [-69.5668, 11.4621],
    address: 'La Vela de Coro, municipio Colina, estado Falcón',
    openingHours: ['Lun-Dom 08:00-20:00'],
    onCall: {
      active: true,
      schedule: 'Lun-Dom 08:00-20:00',
      specialties: ['Medicina general', 'Pediatría'],
      phone: '911 / 171',
    },
    services: ['Consulta general', 'Pediatría', 'Vacunación', 'Control prenatal', 'Curaciones'],
    emergencyCenter: false,
    dataQuality: 'unverified',
    locationPrecision: 'approximate',
    contact: 'Horario y guardia sujetos a confirmación con el centro.',
  },
  {
    code: 'CDI-CORO',
    name: 'Centro de Diagnóstico Integral Coro',
    parish: 'San Antonio',
    type: 'III',
    coordinates: [-69.6795, 11.4048],
    address: 'Casco central de Coro, estado Falcón',
    openingHours: ['24 horas, todos los días'],
    onCall: {
      active: true,
      schedule: '24 horas, todos los días',
      specialties: ['Medicina general', 'Emergencia', 'Imágenes'],
      phone: '911 / 171',
    },
    services: ['Emergencia', 'Diagnóstico por imágenes', 'Laboratorio', 'Consulta general'],
    emergencyCenter: true,
    dataQuality: 'unverified',
    locationPrecision: 'approximate',
    contact: 'Horario y guardia sujetos a confirmación con el centro.',
  },
  {
    code: 'CDI-VELA',
    name: 'Centro de Diagnóstico Integral La Vela',
    parish: 'Municipio Colina',
    type: 'III',
    coordinates: [-69.5702, 11.4592],
    address: 'La Vela de Coro, municipio Colina, estado Falcón',
    openingHours: ['24 horas, todos los días'],
    onCall: {
      active: true,
      schedule: '24 horas, todos los días',
      specialties: ['Medicina general', 'Emergencia'],
      phone: '911 / 171',
    },
    services: ['Emergencia', 'Laboratorio', 'Consulta general'],
    emergencyCenter: true,
    dataQuality: 'unverified',
    locationPrecision: 'approximate',
    contact: 'Horario y guardia sujetos a confirmación con el centro.',
  },
];

interface SupplyTemplate {
  code: string;
  name: string;
  category: string;
  unit: string;
  lot: string;
  expiresAt: Date;
  baseQuantity: number;
}

const supplyTemplates: SupplyTemplate[] = [
  { code: 'VAC-FLU', name: 'Vacuna antigripal estacional', category: 'vacuna', unit: 'dosis', lot: 'FLU-2026-A', expiresAt: new Date('2027-03-31'), baseQuantity: 120 },
  { code: 'TOX-TT', name: 'Toxoide tetánico', category: 'toxoide', unit: 'dosis', lot: 'TT-2026-B', expiresAt: new Date('2027-08-31'), baseQuantity: 80 },
  { code: 'SRO', name: 'Sales de rehidratación oral', category: 'suero', unit: 'sobres', lot: 'SRO-2026-C', expiresAt: new Date('2027-10-31'), baseQuantity: 200 },
  { code: 'SF-09', name: 'Solución fisiológica 0,9 % para nebulización', category: 'nebulizacion', unit: 'frascos', lot: 'SF-2026-D', expiresAt: new Date('2027-09-30'), baseQuantity: 40 },
  { code: 'VAC-SAR', name: 'Vacuna antisarampionosa (SRP)', category: 'vacuna', unit: 'dosis', lot: 'SRP-2026-E', expiresAt: new Date('2027-06-30'), baseQuantity: 60 },
  { code: 'INS-CUR', name: 'Kit de curación estéril', category: 'medicamento_basico', unit: 'kits', lot: 'CUR-2026-F', expiresAt: new Date('2028-01-31'), baseQuantity: 35 },
];

const protocols = [
  {
    title: 'Prevención comunitaria del dengue y control de criaderos',
    topic: 'prevención vectorial',
    content: 'La prevención del dengue se basa en eliminar los recipientes que acumulan agua y en mantener tapados los depósitos de uso doméstico. Revisa semanalmente patios, canaletas, tanques y objetos en desuso; coordina con las autoridades sanitarias locales las jornadas de eliminación de criaderos. Usa ropa de manga larga y repelente autorizado según las indicaciones del personal de salud. Si una persona presenta fiebre con dolor intenso, sangrado o dificultad para mantenerse hidratada, debe acudir a un centro asistencial.',
    source: 'Organización Panamericana de la Salud — Dengue: https://www.paho.org/es/temas/dengue',
    tags: ['dengue', 'vectorial', 'criaderos'],
  },
  {
    title: 'Prevención de la enfermedad diarreica aguda y deshidratación',
    topic: 'enfermedad diarreica',
    content: 'Lávate las manos con agua y jabón antes de preparar alimentos, antes de comer y después de usar el baño. Consume agua segura, lava frutas y verduras y mantén los alimentos refrigerados. La higiene de manos y el agua segura son las medidas preventivas más importantes en el hogar y en la comunidad. Ante diarrea persistente, vómitos repetidos o signos de deshidratación, acude al centro de salud para valoración individual.',
    source: 'Organización Panamericana de la Salud — Enfermedades diarreicas: https://www.paho.org/es/temas/enfermedades-diarreicas',
    tags: ['diarrea', 'agua', 'higiene'],
  },
  {
    title: 'Higiene respiratoria y prevención de infecciones respiratorias',
    topic: 'infecciones respiratorias',
    content: 'Cubre la boca y la nariz al toser o estornudar, lávate las manos con frecuencia y ventila los espacios cerrados. Evita acudir a lugares concurridos si hay síntomas respiratorios y mantén el esquema de vacunación al día. Las personas con dificultad para respirar, labios morados o dolor en el pecho deben buscar atención de emergencia de inmediato.',
    source: 'Organización Panamericana de la Salud — Influenza: https://www.paho.org/es/temas/influenza',
    tags: ['respiratorio', 'influenza', 'higiene'],
  },
  {
    title: 'Vacunación según el esquema nacional',
    topic: 'inmunización',
    content: 'Revisa el carnet de vacunación con el personal del centro de salud y completa las dosis que correspondan según la edad y el esquema nacional. Mantén el carnet en un lugar seguro y lleva un registro de las fechas de aplicación. La vacunación protege a la persona y a la comunidad; ante dudas sobre una vacuna, consulta con el equipo de salud del ambulatorio más cercano.',
    source: 'Organización Panamericana de la Salud — Inmunización: https://www.paho.org/es/temas/inmunizacion',
    tags: ['vacunas', 'esquema', 'prevención'],
  },
  {
    title: 'Control prenatal y señales de alarma en el embarazo',
    topic: 'salud materna',
    content: 'El control prenatal debe iniciarse temprano y mantenerse periódicamente en el centro de salud. Se recomienda alimentación variada, hidratación, actividad física adaptada y asistencia a las consultas programadas. Sangrado vaginal, dolor abdominal intenso, fiebre, salida de líquido o disminución de los movimientos del bebé son señales que requieren atención inmediata en un establecimiento de salud.',
    source: 'Organización Panamericana de la Salud — Salud materna: https://www.paho.org/es/temas/salud-materna',
    tags: ['embarazo', 'prenatal', 'materna'],
  },
  {
    title: 'Prevención y control de la hipertensión arterial',
    topic: 'enfermedades crónicas',
    content: 'La prevención y el control de la hipertensión incluyen reducir el consumo de sal, mantener una alimentación equilibrada, realizar actividad física regular y evitar el tabaco. Las personas con diagnóstico de hipertensión deben asistir a sus controles y seguir las indicaciones del equipo de salud; no deben suspender ni modificar un tratamiento por cuenta propia. Si hay dolor en el pecho, dificultad para respirar o pérdida de conciencia, busca atención de emergencia.',
    source: 'Organización Panamericana de la Salud — Hipertensión: https://www.paho.org/es/temas/hipertension',
    tags: ['hipertensión', 'crónico', 'prevención'],
  },
  {
    title: 'Agua segura, higiene de alimentos y prevención en el hogar',
    topic: 'agua y alimentos',
    content: 'Consume agua potable o agua hervida y enfriada; si no es posible, sigue las indicaciones de la autoridad sanitaria local. Lava las manos antes de manipular alimentos, lava frutas y verduras con agua segura y cocina bien los alimentos de origen animal. Mantén la basura tapada y elimina los encharcamientos alrededor de la vivienda para reducir riesgos sanitarios.',
    source: 'Organización Panamericana de la Salud — Agua, saneamiento e higiene: https://www.paho.org/es/temas/agua-saneamiento-higiene',
    tags: ['agua', 'alimentos', 'higiene'],
  },
  {
    title: 'Prevención del golpe de calor y deshidratación',
    topic: 'calor y hidratación',
    content: 'En días de calor intenso, hidrátate con frecuencia, usa ropa ligera y permanece en espacios frescos o bajo sombra. Evita la exposición prolongada al sol entre las 10:00 y las 16:00 y presta especial atención a niños, personas mayores y personas con enfermedades crónicas. Confusión, piel muy caliente, desmayo o ausencia de sudoración son señales de emergencia: acude de inmediato a un centro asistencial.',
    source: 'Organización Panamericana de la Salud — Calor extremo: https://www.paho.org/es/temas/cambio-climatico-salud',
    tags: ['calor', 'hidratación', 'emergencia'],
  },
  {
    title: 'Cuidado de la salud mental y apoyo comunitario',
    topic: 'salud mental',
    content: 'Mantén rutinas de sueño, alimentación y actividad física, y busca apoyo en familiares, amigos o grupos comunitarios cuando sientas malestar emocional. Escuchar sin juzgar y facilitar el acceso a un profesional de salud mental son acciones de apoyo importantes. Si una persona expresa ideas de hacerse daño o de quitarse la vida, no la dejes sola y busca ayuda urgente en un servicio de salud o a través de las líneas de emergencia.',
    source: 'Organización Panamericana de la Salud — Salud mental: https://www.paho.org/es/temas/salud-mental',
    tags: ['salud mental', 'apoyo', 'emergencia'],
  },
  {
    title: 'Señales de alarma que requieren atención de emergencia',
    topic: 'emergencias',
    content: 'Dolor intenso en el pecho, dificultad para respirar, pérdida de conciencia, convulsiones, sangrado abundante, debilidad súbita de un lado del cuerpo, dificultad para hablar o fiebre con rigidez de cuello requieren atención inmediata. No esperes una respuesta en línea ni te automediques: acude al servicio de emergencia más cercano o contacta los números locales de emergencia. Esta información es preventiva y no sustituye la valoración de un profesional.',
    source: 'Organización Panamericana de la Salud — Emergencias de salud: https://www.paho.org/es/temas/emergencias-salud',
    tags: ['emergencia', 'banderas rojas', 'derivación'],
  },
];

async function seed() {
  const uri = process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/coro_salud';
  console.info(`Conectando a MongoDB: ${uri.replace(/\/\/[^@/]+@/, '//***@')}`);
  await connect(uri);

  const FacilityModel = model(Facility.name, FacilitySchema);
  const SupplyModel = model(Supply.name, SupplySchema);
  const ProtocolModel = model(Protocol.name, ProtocolSchema);

  // Remove the previous demo placeholders so they do not appear as real facilities.
  await FacilityModel.deleteMany({ name: /demo|referencial/i });
  await SupplyModel.deleteMany({ traceCode: /^REF-/ });

  for (const [index, item] of facilities.entries()) {
    const facility = await FacilityModel.findOneAndUpdate(
      { name: item.name },
      {
        $set: {
          name: item.name,
          parish: item.parish,
          type: item.type,
          location: { type: 'Point', coordinates: item.coordinates },
          address: item.address,
          activeOnCallSpecialties: item.onCall.specialties,
          openingHours: item.openingHours,
          onCall: {
            active: item.onCall.active,
            schedule: item.onCall.schedule,
            specialties: item.onCall.specialties,
            phone: item.onCall.phone,
            updatedAt: new Date('2026-11-20T12:00:00.000Z'),
          },
          services: item.services,
          emergencyCenter: item.emergencyCenter,
          dataQuality: item.dataQuality,
          locationPrecision: item.locationPrecision,
          contact: item.contact,
          phone: item.phone,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );

    for (const [supplyIndex, template] of supplyTemplates.entries()) {
      const quantity = Math.max(0, template.baseQuantity + index * 7 - supplyIndex * 11);
      const status = quantity >= 40 ? 'available' : quantity > 0 ? 'limited' : 'unavailable';
      const traceCode = `CORO-${item.code}-${template.code}-2026`;
      await SupplyModel.updateOne(
        { traceCode },
        {
          $set: {
            name: template.name,
            category: template.category,
            facilityId: String(facility._id),
            facilityName: item.name,
            quantity,
            unit: template.unit,
            status,
            traceCode,
            lot: template.lot,
            expiresAt: template.expiresAt,
            lastCountedAt: new Date('2026-11-20T12:00:00.000Z'),
          },
        },
        { upsert: true },
      );
    }
  }

  for (const item of protocols) {
    const embedding = await createEmbedding(`${item.title}\n${item.topic}\n${item.content}`);
    await ProtocolModel.updateOne(
      { title: item.title },
      { $set: { ...item, embedding, locale: 'es-VE', approved: true, version: '2026.1' } },
      { upsert: true },
    );
  }

  await FacilityModel.createIndexes();
  await SupplyModel.createIndexes();
  await ProtocolModel.createIndexes();
  try {
    await ProtocolModel.createSearchIndexes();
    console.info('Índice Atlas Vector Search "protocol_vector_index" solicitado.');
  } catch {
    console.warn('Atlas Vector Search no está disponible en esta conexión; la API usará recuperación local híbrida.');
  }

  const [facilityCount, supplyCount, protocolCount] = await Promise.all([
    FacilityModel.countDocuments({}),
    SupplyModel.countDocuments({}),
    ProtocolModel.countDocuments({ approved: true }),
  ]);
  console.info(`Seed completado: ${facilityCount} centros, ${supplyCount} insumos/vacunas, ${protocolCount} protocolos aprobados.`);
  console.info('Coordenadas marcadas como aproximadas; confirma horarios y guardias con cada centro.');
  await FacilityModel.db.close();
}

void seed().catch(async error => {
  console.error('Seed failed:', error instanceof Error ? error.message : 'unknown error');
  process.exitCode = 1;
  await disconnect().catch(() => undefined);
});
