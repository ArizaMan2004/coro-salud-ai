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
export const DOCUMENT_STATES = ['PROCESANDO', 'INDEXADO', 'ERROR', 'RETIRADO'];

const protocolDocumentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    source: { type: String, required: true, trim: true, maxlength: 120 },
    category: { type: String, enum: PROTOCOL_CATEGORIES, required: true },
    version: { type: String, trim: true, maxlength: 40 },
    publishedAt: Date,
    filePath: String,
    isDemo: { type: Boolean, default: false },
    documentState: { type: String, enum: DOCUMENT_STATES, default: 'PROCESANDO' },
    chunkCount: { type: Number, default: 0 },
    embeddingModel: String,
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    // Borrado lógico (política de la cátedra): nunca se elimina físicamente.
    status: { type: Boolean, default: true, index: true },
  },
  { timestamps: true, collection: 'protocolDocuments' },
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
    status: { type: Boolean, default: true, index: true },
  },
  { timestamps: true, collection: 'protocolChunks' },
);

export const ProtocolChunk = mongoose.model('ProtocolChunk', protocolChunkSchema);
