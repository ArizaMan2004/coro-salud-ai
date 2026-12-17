import mongoose from 'mongoose';
import { PARISHES } from '../../helpers/geo.js';

export const CAMPAIGN_TYPES = ['VACUNACION', 'CONTROL_PRENATAL', 'FUMIGACION', 'DESPARASITACION', 'OTRA'];
export const CAMPAIGN_STATES = ['PROGRAMADA', 'EN_CURSO', 'FINALIZADA', 'CANCELADA'];

/** Jornada preventiva (infra-docs/00-global/ARQUITECTURA.md §4.7). */
const campaignSchema = new mongoose.Schema(
  {
    type: { type: String, enum: CAMPAIGN_TYPES, required: true },
    title: { type: String, required: true, trim: true, maxlength: 150 },
    description: { type: String, trim: true, maxlength: 1000 },
    ambulatoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Ambulatory' },
    place: { type: String, trim: true, maxlength: 200 },
    parishes: { type: [{ type: String, enum: PARISHES }], validate: (v) => v.length > 0 },
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, required: true },
    targetGroup: { type: String, trim: true, maxlength: 120 },
    relatedAlertId: { type: mongoose.Schema.Types.ObjectId, ref: 'EpidemicAlert' },
    campaignState: { type: String, enum: CAMPAIGN_STATES, default: 'PROGRAMADA' },
    notifiedAt: Date,
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    isDemoData: { type: Boolean, default: false },
    // Borrado lógico (política de la cátedra): nunca se elimina físicamente.
    status: { type: Boolean, default: true, index: true },
  },
  { timestamps: true, collection: 'campaigns' },
);

campaignSchema.index({ parishes: 1, startsAt: 1 });
campaignSchema.index({ campaignState: 1, endsAt: 1 });

export const Campaign = mongoose.model('Campaign', campaignSchema);
