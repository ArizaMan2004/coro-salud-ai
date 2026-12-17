import mongoose from 'mongoose';
import { Ambulatory, presentAmbulatory } from './ambulatory.model.js';
import { Supply, SupplyStock } from './supply.model.js';
import { toPoint } from '../../helpers/geo.js';
import { normalize } from '../../helpers/text.js';

/**
 * Lista centros con filtros. Si llega lat/lng ordena por distancia ($geoNear),
 * si no, por nombre.
 */
export async function listAmbulatories({ lat, lng, specialty, parish, type, openNow, maxDistance, limit }, at = new Date()) {
  const match = { status: true };
  if (parish) match.parish = parish;
  if (type) match.type = type;
  if (specialty) match.$or = [{ services: specialty }, { 'guards.specialty': specialty }];

  let rows;
  if (lat !== undefined) {
    rows = await Ambulatory.aggregate([
      {
        $geoNear: {
          near: toPoint(lat, lng),
          distanceField: 'distanceMeters',
          maxDistance,
          spherical: true,
          query: match,
        },
      },
      { $limit: openNow ? 500 : limit },
    ]);
  } else {
    rows = await Ambulatory.find(match).sort({ name: 1 }).limit(openNow ? 500 : limit).lean();
  }

  let result = rows.map((r) => presentAmbulatory(r, { distanceMeters: r.distanceMeters, at }));
  if (openNow) result = result.filter((a) => a.openNow).slice(0, limit);
  if (specialty) {
    // Prioriza centros con guardia activa de la especialidad pedida.
    result.sort((a, b) => hasGuard(b, specialty) - hasGuard(a, specialty));
  }
  return result;
}

const hasGuard = (a, specialty) => (a.activeGuards.some((g) => g.specialty === specialty) ? 1 : 0);

/**
 * Centros abiertos más cercanos. Si se pide especialidad, solo los que tienen
 * guardia activa de esa especialidad ahora (o la ofrecen dentro de su horario).
 */
export async function nearestOpen({ lat, lng, specialty, limit = 3, maxDistance = 30000 }, at = new Date()) {
  const candidates = await listAmbulatories({ lat, lng, maxDistance, limit: 100 }, at);
  return candidates
    .filter((a) => a.openNow)
    .filter(
      (a) =>
        !specialty ||
        a.activeGuards.some((g) => g.specialty === specialty) ||
        (a.services.includes(specialty) && a.withinOpeningHours),
    )
    .slice(0, limit);
}

/** Centro de emergencia más cercano (para banderas rojas): hospital o guardia de EMERGENCIA activa. */
export async function nearestEmergency({ lat, lng }, at = new Date()) {
  const filter = (a) => a.type === 'HOSPITAL' || a.activeGuards.some((g) => g.specialty === 'EMERGENCIA');
  if (lat !== undefined) {
    const list = await listAmbulatories({ lat, lng, maxDistance: 50000, limit: 100 }, at);
    const found = list.filter(filter);
    if (found.length) return found[0];
  }
  const hospital = await Ambulatory.findOne({ type: 'HOSPITAL', status: true }).lean();
  return hospital ? presentAmbulatory(hospital, { at }) : null;
}

/** Busca insumos del catálogo por texto (nombre o alias, sin acentos). */
export async function findSupplies(q, { category } = {}) {
  const filter = { status: true };
  if (category) filter.category = category;
  const all = await Supply.find(filter).lean();
  if (!q) return all;
  const nq = normalize(q);
  const words = nq.split(' ').filter((w) => w.length > 2);
  return all.filter((s) => {
    const hay = normalize([s.name, s.code, ...(s.aliases ?? [])].join(' '));
    return hay.includes(nq) || (words.length > 0 && words.every((w) => hay.includes(w)));
  });
}

/**
 * Disponibilidad de insumos en la red: por cada centro con stock, ordenado por
 * distancia si llega lat/lng.
 */
export async function searchAvailability(
  { q, supplyId, category, includeOutOfStock, lat, lng, maxDistance, limit },
  at = new Date(),
) {
  const supplies = supplyId
    ? await Supply.find({ _id: supplyId, status: true }).lean()
    : await findSupplies(q, { category });
  if (supplies.length === 0) return { supplies: [], results: [] };

  const stockFilter = { supplyId: { $in: supplies.map((s) => s._id) } };
  if (!includeOutOfStock) stockFilter.stockState = { $in: ['DISPONIBLE', 'BAJO'] };
  const stocks = await SupplyStock.find(stockFilter).lean();

  const centerIds = [...new Set(stocks.map((s) => String(s.ambulatoryId)))];
  const centers =
    lat !== undefined
      ? await Ambulatory.aggregate([
          {
            $geoNear: {
              near: toPoint(lat, lng),
              distanceField: 'distanceMeters',
              maxDistance,
              spherical: true,
              query: { _id: { $in: centerIds.map((id) => new mongoose.Types.ObjectId(id)) }, status: true },
            },
          },
        ])
      : await Ambulatory.find({ _id: { $in: centerIds }, status: true }).lean();
  const centerById = new Map(centers.map((c) => [String(c._id), c]));
  const supplyById = new Map(supplies.map((s) => [String(s._id), s]));

  const results = stocks
    .filter((s) => centerById.has(String(s.ambulatoryId)))
    .map((s) => {
      const c = centerById.get(String(s.ambulatoryId));
      const sup = supplyById.get(String(s.supplyId));
      return {
        supply: presentSupply(sup),
        stockState: s.stockState,
        quantity: s.quantity,
        reportedAt: s.reportedAt,
        center: presentAmbulatory(c, { distanceMeters: c.distanceMeters, at }),
      };
    })
    .sort((a, b) => {
      const order = { DISPONIBLE: 0, BAJO: 1, AGOTADO: 2 };
      const byDistance = (a.center.distanceMeters ?? 0) - (b.center.distanceMeters ?? 0);
      return byDistance !== 0 ? byDistance : order[a.stockState] - order[b.stockState];
    })
    .slice(0, limit);

  return { supplies: supplies.map(presentSupply), results };
}

export const presentSupply = (s) => ({
  id: String(s._id),
  code: s.code,
  name: s.name,
  category: s.category,
  presentation: s.presentation,
  requiresPrescription: s.requiresPrescription,
});

/** Inventario completo de un centro. */
export async function stockOfCenter(ambulatoryId) {
  const stocks = await SupplyStock.find({ ambulatoryId }).populate('supplyId').lean();
  return stocks
    .filter((s) => s.supplyId)
    .map((s) => ({
      supply: presentSupply(s.supplyId),
      quantity: s.quantity,
      lowStockThreshold: s.lowStockThreshold,
      stockState: s.stockState,
      expiresAt: s.expiresAt,
      reportedAt: s.reportedAt,
    }));
}
