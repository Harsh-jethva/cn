import mongoose, { Schema, Document } from 'mongoose';
import { LocationVerificationStatus, GeoJSONPointCoordinates } from '@campusnav/shared';

export interface IEntrance extends Document {
  id: string;
  buildingId: string;
  name: string;
  coordinates: GeoJSONPointCoordinates;
  isPedestrianAccessible: boolean;
  isAccessibilityCompatible: boolean;
  verificationStatus: LocationVerificationStatus;
  source: string;
  sourceReference?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const entranceSchema = new Schema<IEntrance>(
  {
    id: { type: String, required: true, unique: true, index: true },
    buildingId: { type: String, required: true, index: true },
    name: { type: String, required: true, trim: true },
    coordinates: {
      type: [Number], // [longitude, latitude]
      required: true,
    },
    isPedestrianAccessible: { type: Boolean, default: true },
    isAccessibilityCompatible: { type: Boolean, default: true, index: true },
    verificationStatus: {
      type: String,
      enum: Object.values(LocationVerificationStatus),
      default: LocationVerificationStatus.UNVERIFIED,
      index: true,
    },
    source: { type: String, required: true, default: 'SYNTHETIC_TEST_FIXTURE' },
    sourceReference: { type: String },
    isActive: { type: Boolean, default: true, index: true },
  },
  {
    timestamps: true,
  },
);

entranceSchema.index({ buildingId: 1, verificationStatus: 1, isActive: 1 });
entranceSchema.index({ coordinates: '2dsphere' });

export const EntranceModel = mongoose.model<IEntrance>('Entrance', entranceSchema);
