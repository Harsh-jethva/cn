import mongoose, { Schema, Document } from 'mongoose';
import { EventStatus, EventVisibility } from '@campusnav/shared';

export interface IEvent extends Document {
  id: string;
  title: string;
  description: string;
  organizer: string;
  startAt: Date;
  endAt: Date;
  locationId: string;
  status: EventStatus;
  visibility: EventVisibility;
  createdBy: string;
  isActive: boolean;
  needsReview?: boolean;
  reviewReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const eventSchema = new Schema<IEvent>(
  {
    id: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true, trim: true, index: true },
    description: { type: String, required: true, trim: true },
    organizer: { type: String, required: true, trim: true, index: true },
    startAt: { type: Date, required: true, index: true },
    endAt: { type: Date, required: true, index: true },
    locationId: { type: String, required: true, index: true },
    status: {
      type: String,
      enum: Object.values(EventStatus),
      default: EventStatus.DRAFT,
      index: true,
    },
    visibility: {
      type: String,
      enum: Object.values(EventVisibility),
      default: EventVisibility.PUBLIC,
      index: true,
    },
    createdBy: { type: String, required: true, index: true },
    isActive: { type: Boolean, default: true, index: true },
    needsReview: { type: Boolean, default: false, index: true },
    reviewReason: { type: String },
  },
  {
    timestamps: true,
  },
);

eventSchema.index({ status: 1, visibility: 1, startAt: 1 });
eventSchema.index({ locationId: 1, status: 1 });

export const EventModel = mongoose.model<IEvent>('CampusEvent', eventSchema);
