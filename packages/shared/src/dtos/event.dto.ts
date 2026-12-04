import { z } from 'zod';
import { EventStatus, EventVisibility } from '../enums.js';
import { BuildingLocation } from '../spatial-types.js';

export interface CampusEvent {
  id: string;
  title: string;
  description: string;
  organizer: string;
  startAt: string; // ISO 8601
  endAt: string; // ISO 8601
  locationId: string;
  status: EventStatus;
  visibility: EventVisibility;
  navigationAvailable: boolean;
  needsReview?: boolean;
  reviewReason?: string;
  location?: BuildingLocation | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export const createEventDtoSchema = z
  .object({
    title: z.string().min(3, 'Title must be at least 3 characters long').max(120),
    description: z.string().min(5, 'Description must be at least 5 characters long').max(2000),
    organizer: z.string().min(2, 'Organizer must be at least 2 characters long').max(100),
    startAt: z.string().datetime({ message: 'startAt must be a valid ISO-8601 datetime string' }),
    endAt: z.string().datetime({ message: 'endAt must be a valid ISO-8601 datetime string' }),
    locationId: z.string().min(1, 'locationId is required'),
    visibility: z.nativeEnum(EventVisibility).default(EventVisibility.PUBLIC),
    status: z.nativeEnum(EventStatus).optional().default(EventStatus.DRAFT),
  })
  .refine(
    (data) => {
      const start = new Date(data.startAt).getTime();
      const end = new Date(data.endAt).getTime();
      return end > start;
    },
    {
      message: 'endAt must be strictly after startAt',
      path: ['endAt'],
    },
  );

export type CreateEventDto = z.infer<typeof createEventDtoSchema>;

export const updateEventDtoSchema = z
  .object({
    title: z.string().min(3).max(120).optional(),
    description: z.string().min(5).max(2000).optional(),
    organizer: z.string().min(2).max(100).optional(),
    startAt: z.string().datetime().optional(),
    endAt: z.string().datetime().optional(),
    locationId: z.string().min(1).optional(),
    visibility: z.nativeEnum(EventVisibility).optional(),
    status: z.nativeEnum(EventStatus).optional(),
  })
  .refine(
    (data) => {
      if (data.startAt && data.endAt) {
        return new Date(data.endAt).getTime() > new Date(data.startAt).getTime();
      }
      return true;
    },
    {
      message: 'endAt must be strictly after startAt',
      path: ['endAt'],
    },
  );

export type UpdateEventDto = z.infer<typeof updateEventDtoSchema>;

export const listEventsQuerySchema = z.object({
  search: z.string().optional(),
  status: z.nativeEnum(EventStatus).optional(),
  visibility: z.nativeEnum(EventVisibility).optional(),
  locationId: z.string().optional(),
  upcoming: z
    .preprocess((val) => {
      if (typeof val === 'string') {
        if (val.toLowerCase() === 'true') return true;
        if (val.toLowerCase() === 'false') return false;
      }
      return val;
    }, z.boolean().optional())
    .optional(),
  limit: z.coerce.number().int().min(1).max(100).optional().default(50),
  page: z.coerce.number().int().min(1).optional().default(1),
});

export type ListEventsQueryDto = z.infer<typeof listEventsQuerySchema>;
