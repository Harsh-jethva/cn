import mongoose, { Schema, Document } from 'mongoose';
import {
  FacilityCapabilityStatus,
  LocationVerificationStatus,
  GeoJSONPointCoordinates,
} from '@campusnav/shared';

export interface IBuilding extends Document {
  id: string;
  name: string;
  code: string;
  description?: string;
  coordinates: GeoJSONPointCoordinates;
  footprintGeometry?: {
    type: string;
    coordinates: GeoJSONPointCoordinates[][];
  };
  exteriorEntranceIds: string[];
  departmentNames?: string[];
  verificationStatus: LocationVerificationStatus;
  source: string;
  sourceReference?: string;
  isActive: boolean;
  textualGuidance?: string;
  capabilityStatus?: FacilityCapabilityStatus;
  needsReview?: boolean;
  reviewReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const buildingSchema = new Schema<IBuilding>(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true, index: true },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    description: { type: String },
    coordinates: {
      type: [Number], // [longitude, latitude]
      required: true,
    },
    footprintGeometry: {
      type: { type: String, enum: ['Polygon'], default: 'Polygon' },
      coordinates: [[[Number]]],
    },
    exteriorEntranceIds: [{ type: String }],
    departmentNames: [{ type: String }],
    verificationStatus: {
      type: String,
      enum: Object.values(LocationVerificationStatus),
      default: LocationVerificationStatus.UNVERIFIED,
      index: true,
    },
    source: { type: String, required: true, default: 'SYNTHETIC_TEST_FIXTURE' },
    sourceReference: { type: String },
    isActive: { type: Boolean, default: true, index: true },
    textualGuidance: { type: String },
    capabilityStatus: {
      type: String,
      enum: Object.values(FacilityCapabilityStatus),
      index: true,
    },
    needsReview: { type: Boolean, default: false, index: true },
    reviewReason: { type: String },
  },
  {
    timestamps: true,
  },
);

buildingSchema.index({ verificationStatus: 1, isActive: 1 });
buildingSchema.index({ coordinates: '2dsphere' });

export const BuildingModel = mongoose.model<IBuilding>('Building', buildingSchema);
