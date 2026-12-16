import mongoose from 'mongoose';
import { PARISHES } from '../../helpers/geo.js';

export const CAMPAIGN_TYPES = ['VACUNACION', 'CONTROL_PRENATAL', 'FUMIGACION', 'DESPARASITACION', 'OTRA'];
export const CAMPAIGN_STATUS = ['PROGRAMADA', 'EN_CURSO', 'FINALIZADA', 'CANCELADA'];

/** Jornada preventiva (context/system_context.md §4.7). */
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
    status: { type: String, enum: CAMPAIGN_STATUS, default: 'PROGRAMADA' },
    notifiedAt: Date,
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    isDemoData: { type: Boolean, default: false },
  },
  { timestamps: true },
);

campaignSchema.index({ parishes: 1, startsAt: 1 });
campaignSchema.index({ status: 1, endsAt: 1 });

export const Campaign = mongoose.model('Campaign', campaignSchema);
