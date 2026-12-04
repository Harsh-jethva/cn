import mongoose, { Schema, Document } from 'mongoose';
import { FacilityCategory, LocationVerificationStatus } from '@campusnav/shared';

export interface IFacilityContact {
  email?: string;
  phone?: string;
  officeHours?: string;
  website?: string;
}

export interface IFacility extends Document {
  id: string;
  name: string;
  shortName?: string;
  code?: string;
  category: FacilityCategory;
  description: string;
  departments: string[];
  facilities: string[];
  amenities: string[];
  contactInfo?: IFacilityContact;
  textualGuidance?: string;
  buildingId?: string;
  isActive: boolean;
  source: string;
  sourceReference?: string;
  verificationStatus: LocationVerificationStatus;
  needsReview?: boolean;
  reviewReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const facilitySchema = new Schema<IFacility>(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true, index: true },
    shortName: { type: String, trim: true },
    code: { type: String, trim: true, uppercase: true, index: true },
    category: {
      type: String,
      enum: Object.values(FacilityCategory),
      required: true,
      index: true,
    },
    description: { type: String, required: true, trim: true },
    departments: [{ type: String, trim: true }],
    facilities: [{ type: String, trim: true }],
    amenities: [{ type: String, trim: true }],
    contactInfo: {
      email: { type: String, trim: true },
      phone: { type: String, trim: true },
      officeHours: { type: String, trim: true },
      website: { type: String, trim: true },
    },
    textualGuidance: { type: String, trim: true },
    buildingId: { type: String, index: true },
    isActive: { type: Boolean, default: true, index: true },
    source: { type: String, required: true, default: 'SYNTHETIC_TEST_FIXTURE' },
    sourceReference: { type: String },
    verificationStatus: {
      type: String,
      enum: Object.values(LocationVerificationStatus),
      default: LocationVerificationStatus.UNVERIFIED,
      index: true,
    },
    needsReview: { type: Boolean, default: false, index: true },
    reviewReason: { type: String },
  },
  {
    timestamps: true,
  },
);

facilitySchema.index({ category: 1, isActive: 1 });
facilitySchema.index({ buildingId: 1, isActive: 1 });
facilitySchema.index({ name: 'text', description: 'text', code: 'text', shortName: 'text' });

export const FacilityModel = mongoose.model<IFacility>('CampusFacility', facilitySchema);
