import mongoose, { Schema, Document } from 'mongoose';
import { LocationVerificationStatus, GeoJSONPointCoordinates } from '@campusnav/shared';

export interface IPedestrianNode extends Document {
  id: string;
  coordinates: GeoJSONPointCoordinates;
  connectedEdgeIds: string[];
  associatedEntranceId?: string;
  associatedBuildingId?: string;
  verificationStatus: LocationVerificationStatus;
  source: string;
  sourceReference?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const pedestrianNodeSchema = new Schema<IPedestrianNode>(
  {
    id: { type: String, required: true, unique: true, index: true },
    coordinates: {
      type: [Number], // [longitude, latitude]
      required: true,
    },
    connectedEdgeIds: [{ type: String }],
    associatedEntranceId: { type: String, index: true },
    associatedBuildingId: { type: String, index: true },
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

pedestrianNodeSchema.index({ verificationStatus: 1, isActive: 1 });
pedestrianNodeSchema.index({ coordinates: '2dsphere' });

export const PedestrianNodeModel = mongoose.model<IPedestrianNode>(
  'PedestrianNode',
  pedestrianNodeSchema,
);
