import mongoose, { Schema, Document } from 'mongoose';
import { CampusBoundaryFeature, CampusGateFeature } from '@campusnav/shared';

export interface ICampusMetadata extends Document {
  key: string;
  datasetVersion: string;
  gates: CampusGateFeature[];
  campusBoundary: CampusBoundaryFeature | null;
  createdAt: Date;
  updatedAt: Date;
}

const campusMetadataSchema = new Schema<ICampusMetadata>(
  {
    key: { type: String, required: true, unique: true, index: true },
    datasetVersion: { type: String, required: true },
    gates: { type: Schema.Types.Mixed, default: [] },
    campusBoundary: { type: Schema.Types.Mixed, default: null },
  },
  {
    timestamps: true,
  },
);

export const CampusMetadataModel = mongoose.model<ICampusMetadata>(
  'CampusMetadata',
  campusMetadataSchema,
);
