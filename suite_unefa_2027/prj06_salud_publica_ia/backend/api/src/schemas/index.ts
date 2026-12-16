import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export const PARISHES = ['Santa Ana', 'San Antonio', 'San Gabriel', 'Guzmán Guillermo', 'Municipio Colina'] as const;
export const CENTER_TYPES = ['I', 'II', 'III', 'hospital'] as const;
export const SUPPLY_CATEGORIES = ['vacuna', 'suero', 'nebulizacion', 'toxoide', 'medicamento_basico'] as const;
export const SUPPLY_STATUSES = ['available', 'limited', 'unavailable', 'unknown'] as const;
export const SYMPTOM_CATEGORIES = ['respiratorio', 'gastrointestinal', 'febril', 'vectorial', 'otro'] as const;

export type Point = { type: 'Point'; coordinates: [number, number] };

@Schema({ _id: false })
export class OnCall {
  @Prop({ default: false }) active!: boolean;
  @Prop({ default: '' }) schedule!: string;
  @Prop({ type: [String], default: [] }) specialties!: string[];
  @Prop() phone?: string;
  @Prop() updatedAt?: Date;
}
export const OnCallSchema = SchemaFactory.createForClass(OnCall);

@Schema({ timestamps: true })
export class Facility {
  @Prop({ required: true, unique: true, trim: true }) name!: string;
  @Prop({ required: true, enum: PARISHES }) parish!: string;
  @Prop({ required: true, enum: CENTER_TYPES }) type!: string;
  @Prop({ type: Object, required: true }) location!: Point;
  @Prop({ default: '' }) address!: string;
  @Prop({ type: [String], default: [] }) activeOnCallSpecialties!: string[];
  @Prop({ type: [String], default: [] }) openingHours!: string[];
  @Prop({ type: OnCallSchema, default: () => ({ active: false, schedule: '', specialties: [] }) }) onCall!: OnCall;
  @Prop({ type: [String], default: [] }) services!: string[];
  @Prop({ default: false }) emergencyCenter!: boolean;
  @Prop({ required: true, enum: ['verified', 'unverified'], default: 'unverified' }) dataQuality!: string;
  @Prop({ required: true, enum: ['verified', 'approximate'], default: 'approximate' }) locationPrecision!: string;
  @Prop() contact?: string;
  @Prop() phone?: string;
}
export const FacilitySchema = SchemaFactory.createForClass(Facility);
FacilitySchema.index({ location: '2dsphere' });
FacilitySchema.index({ parish: 1, type: 1 });
FacilitySchema.index({ 'onCall.active': 1, parish: 1 });

@Schema({ timestamps: true })
export class Supply {
  @Prop({ required: true, trim: true }) name!: string;
  @Prop({ required: true, enum: SUPPLY_CATEGORIES }) category!: string;
  @Prop({ required: true, type: String, ref: Facility.name }) facilityId!: string;
  @Prop({ default: '' }) facilityName!: string;
  @Prop({ required: true, min: 0, default: 0 }) quantity!: number;
  @Prop({ default: 'unidades' }) unit!: string;
  @Prop({ required: true, enum: SUPPLY_STATUSES, default: 'unknown' }) status!: string;
  @Prop({ required: true, unique: true }) traceCode!: string;
  @Prop({ default: '' }) lot!: string;
  @Prop() expiresAt?: Date;
  @Prop() lastCountedAt?: Date;
}
export const SupplySchema = SchemaFactory.createForClass(Supply);
SupplySchema.index({ category: 1, status: 1 });
SupplySchema.index({ facilityId: 1, category: 1 });

@Schema({ timestamps: true })
export class Protocol {
  @Prop({ required: true, unique: true }) title!: string;
  @Prop({ required: true }) topic!: string;
  @Prop({ required: true }) content!: string;
  @Prop({ required: true }) source!: string;
  @Prop({ type: [Number], default: [] }) embedding!: number[];
  @Prop({ default: 'es-VE' }) locale!: string;
  @Prop({ type: [String], default: [] }) tags!: string[];
  @Prop({ default: true }) approved!: boolean;
  @Prop({ default: '2026.1' }) version!: string;
}
export const ProtocolSchema = SchemaFactory.createForClass(Protocol);
ProtocolSchema.index({ topic: 1 });
ProtocolSchema.index({ approved: 1, locale: 1 });
// Atlas Vector Search index definition (created only when the deployment supports it).
ProtocolSchema.searchIndex({
  name: 'protocol_vector_index',
  type: 'vectorSearch',
  definition: {
    fields: [
      { type: 'vector', path: 'embedding', numDimensions: 1536, similarity: 'cosine' },
      { type: 'filter', path: 'locale' },
      { type: 'filter', path: 'approved' },
    ],
  },
});

@Schema({ timestamps: true })
export class CommunityReport {
  @Prop({ required: true, enum: SYMPTOM_CATEGORIES }) symptomCategory!: string;
  @Prop({ type: [Number], required: true }) embedding!: number[];
  @Prop({ type: Object, required: true }) location!: Point;
  @Prop({ required: true }) parish!: string;
  @Prop({ default: Date.now }) reportedAt!: Date;
}
export const CommunityReportSchema = SchemaFactory.createForClass(CommunityReport);
CommunityReportSchema.index({ location: '2dsphere' });
CommunityReportSchema.index({ reportedAt: -1, symptomCategory: 1 });
// The raw text is never stored. Vector + precise point expire after 7 days.
CommunityReportSchema.index({ reportedAt: 1 }, { expireAfterSeconds: 604800 });
export type CommunityReportDocument = HydratedDocument<CommunityReport>;
