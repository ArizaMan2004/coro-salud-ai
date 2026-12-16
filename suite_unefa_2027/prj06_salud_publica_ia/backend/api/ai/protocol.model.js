import mongoose from 'mongoose';

export const PROTOCOL_CATEGORIES = [
  'TRIAJE',
  'PEDIATRIA',
  'ENFERMEDADES_VECTORIALES',
  'GASTROINTESTINAL',
  'RESPIRATORIO',
  'MATERNO_INFANTIL',
  'VACUNACION',
  'ACCIDENTES_OFIDICOS',
  'CRONICOS',
];

const protocolDocumentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    source: { type: String, required: true, trim: true, maxlength: 120 },
    category: { type: String, enum: PROTOCOL_CATEGORIES, required: true },
    version: { type: String, trim: true, maxlength: 40 },
    publishedAt: Date,
    filePath: String,
    isDemo: { type: Boolean, default: false },
    status: { type: String, enum: ['PROCESANDO', 'INDEXADO', 'ERROR', 'RETIRADO'], default: 'PROCESANDO' },
    chunkCount: { type: Number, default: 0 },
    embeddingModel: String,
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

export const ProtocolDocument = mongoose.model('ProtocolDocument', protocolDocumentSchema);

const protocolChunkSchema = new mongoose.Schema(
  {
    documentId: { type: mongoose.Schema.Types.ObjectId, ref: 'ProtocolDocument', required: true, index: true },
    chunkIndex: { type: Number, required: true },
    text: { type: String, required: true },
    embedding: { type: [Number], required: true },
    embeddingModel: { type: String, required: true },
    category: { type: String, enum: PROTOCOL_CATEGORIES, required: true, index: true },
    containsRedFlags: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export const ProtocolChunk = mongoose.model('ProtocolChunk', protocolChunkSchema);
