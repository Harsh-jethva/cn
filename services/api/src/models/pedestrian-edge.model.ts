import mongoose, { Schema, Document } from 'mongoose';
import { LocationVerificationStatus, GeoJSONPointCoordinates } from '@campusnav/shared';

export interface IPedestrianEdge extends Document {
  id: string;
  startNodeId: string;
  endNodeId: string;
  geometry: GeoJSONPointCoordinates[];
  distanceMeters: number;
  isAccessible: boolean;
  surfaceType: string;
  speedMetersPerSecond?: number;
  verificationStatus: LocationVerificationStatus;
  source: string;
  sourceReference?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const pedestrianEdgeSchema = new Schema<IPedestrianEdge>(
  {
    id: { type: String, required: true, unique: true, index: true },
    startNodeId: { type: String, required: true, index: true },
    endNodeId: { type: String, required: true, index: true },
    geometry: {
      type: [[Number]], // Array of [longitude, latitude]
      required: true,
    },
    distanceMeters: { type: Number, required: true, min: 0.01 },
    isAccessible: { type: Boolean, default: true, index: true },
    surfaceType: { type: String, default: 'Paved' },
    speedMetersPerSecond: { type: Number, default: 1.34 },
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

pedestrianEdgeSchema.index({ startNodeId: 1, endNodeId: 1 });
pedestrianEdgeSchema.index({ verificationStatus: 1, isAccessible: 1, isActive: 1 });

export const PedestrianEdgeModel = mongoose.model<IPedestrianEdge>(
  'PedestrianEdge',
  pedestrianEdgeSchema,
);
