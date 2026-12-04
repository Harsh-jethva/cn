import { z } from 'zod';
import { FacilityCategory, LocationVerificationStatus } from '../enums.js';
import { BuildingLocation } from '../spatial-types.js';

export interface DirectoryFacilityContact {
  email?: string;
  phone?: string;
  officeHours?: string;
  website?: string;
}

export interface DirectoryFacility {
  id: string;
  name: string;
  shortName?: string;
  code?: string;
  category: FacilityCategory;
  description: string;
  departments?: string[];
  facilities?: string[];
  amenities?: string[];
  contactInfo?: DirectoryFacilityContact;
  textualGuidance?: string;
  buildingId?: string;
  building?: BuildingLocation | null;
  navigationAvailable: boolean;
  needsReview?: boolean;
  reviewReason?: string;
  isActive: boolean;
  source: string;
  sourceReference?: string;
  verificationStatus: LocationVerificationStatus;
  createdAt: string; // ISO 8601
  updatedAt: string; // ISO 8601
}

export const directoryFacilityContactSchema = z.object({
  email: z.string().email('Invalid contact email').optional().or(z.literal('')),
  phone: z.string().max(30, 'Phone must be at most 30 characters').optional().or(z.literal('')),
  officeHours: z
    .string()
    .max(100, 'Office hours must be at most 100 characters')
    .optional()
    .or(z.literal('')),
  website: z.string().url('Invalid website URL').optional().or(z.literal('')),
});

export const createDirectoryFacilityDtoSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters long').max(150),
  shortName: z.string().max(50).optional(),
  code: z.string().max(30).optional(),
  category: z.nativeEnum(FacilityCategory),
  description: z.string().min(5, 'Description must be at least 5 characters long').max(2500),
  departments: z.array(z.string().trim().min(1)).optional().default([]),
  facilities: z.array(z.string().trim().min(1)).optional().default([]),
  amenities: z.array(z.string().trim().min(1)).optional().default([]),
  contactInfo: directoryFacilityContactSchema.optional(),
  textualGuidance: z.string().max(500).optional(),
  buildingId: z.string().min(1).optional(),
  source: z.string().optional().default('SYNTHETIC_TEST_FIXTURE'),
  sourceReference: z.string().optional(),
  verificationStatus: z
    .nativeEnum(LocationVerificationStatus)
    .optional()
    .default(LocationVerificationStatus.UNVERIFIED),
  isActive: z.boolean().optional().default(true),
});

export type CreateDirectoryFacilityDto = z.infer<typeof createDirectoryFacilityDtoSchema>;

export const updateDirectoryFacilityDtoSchema = z.object({
  name: z.string().min(2).max(150).optional(),
  shortName: z.string().max(50).optional(),
  code: z.string().max(30).optional(),
  category: z.nativeEnum(FacilityCategory).optional(),
  description: z.string().min(5).max(2500).optional(),
  departments: z.array(z.string().trim().min(1)).optional(),
  facilities: z.array(z.string().trim().min(1)).optional(),
  amenities: z.array(z.string().trim().min(1)).optional(),
  contactInfo: directoryFacilityContactSchema.optional(),
  textualGuidance: z.string().max(500).optional(),
  buildingId: z.string().min(1).optional().nullable(),
  source: z.string().optional(),
  sourceReference: z.string().optional(),
  verificationStatus: z.nativeEnum(LocationVerificationStatus).optional(),
  isActive: z.boolean().optional(),
});

export type UpdateDirectoryFacilityDto = z.infer<typeof updateDirectoryFacilityDtoSchema>;

export const listDirectoryFacilitiesQuerySchema = z.object({
  q: z.string().optional(),
  category: z.nativeEnum(FacilityCategory).optional(),
  buildingId: z.string().optional(),
  verificationStatus: z.nativeEnum(LocationVerificationStatus).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional().default(50),
  page: z.coerce.number().int().min(1).optional().default(1),
});

export type ListDirectoryFacilitiesQueryDto = z.infer<typeof listDirectoryFacilitiesQuerySchema>;

export interface DirectoryFacilityListResponse {
  items: DirectoryFacility[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
