import mongoose from 'mongoose';

export const SUPPLY_CATEGORIES = [
  'VACUNA',
  'SUERO',
  'ANTIOFIDICO',
  'MEDICAMENTO_ESENCIAL',
  'MEDICAMENTO_CRONICO',
  'INSUMO_NEBULIZACION',
  'MATERIAL_CURACION',
];
export const STOCK_STATES = ['DISPONIBLE', 'BAJO', 'AGOTADO'];

/** Catálogo de insumos esenciales (nombres genéricos, sin marcas). */
const supplySchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    aliases: [{ type: String, trim: true, lowercase: true }], // para búsqueda ("calentura" no aplica aquí, p. ej. "toxoide")
    category: { type: String, enum: SUPPLY_CATEGORIES, required: true },
    presentation: { type: String, trim: true, maxlength: 60 },
    requiresPrescription: { type: Boolean, default: false },
    status: { type: Boolean, default: true, index: true },
  },
  { timestamps: true, collection: 'supplies' },
);

supplySchema.index({ name: 'text', aliases: 'text' }, { default_language: 'spanish' });

export const Supply = mongoose.model('Supply', supplySchema);

/** El servidor calcula el estado; el cliente nunca lo envía. */
export function computeStockState(quantity, threshold, expiresAt, at = new Date()) {
  if (quantity <= 0 || (expiresAt && expiresAt <= at)) return 'AGOTADO';
  if (quantity <= threshold) return 'BAJO';
  return 'DISPONIBLE';
}

/** Inventario de un insumo en un centro. */
const supplyStockSchema = new mongoose.Schema(
  {
    ambulatoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Ambulatory', required: true },
    supplyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supply', required: true },
    quantity: { type: Number, required: true, min: 0, validate: Number.isInteger },
    lowStockThreshold: { type: Number, default: 5, min: 0, validate: Number.isInteger },
    stockState: { type: String, enum: STOCK_STATES },
    expiresAt: Date,
    reportedAt: { type: Date, default: Date.now },
    reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    status: { type: Boolean, default: true, index: true },
  },
  { timestamps: true, collection: 'supplyStocks' },
);

supplyStockSchema.index({ ambulatoryId: 1, supplyId: 1 }, { unique: true });
supplyStockSchema.index({ supplyId: 1, stockState: 1 });

supplyStockSchema.pre('save', function setStockState() {
  this.stockState = computeStockState(this.quantity, this.lowStockThreshold, this.expiresAt);
});

export const SupplyStock = mongoose.model('SupplyStock', supplyStockSchema);
