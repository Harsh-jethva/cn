import { describe, it, expect } from 'vitest';
import {
  FacilityCategory,
  LocationVerificationStatus,
  UserPermission,
  UserRole,
  hasPermission,
  createDirectoryFacilityDtoSchema,
  updateDirectoryFacilityDtoSchema,
  listDirectoryFacilitiesQuerySchema,
} from './index.js';

describe('Directory Enums & Permissions', () => {
  it('should define all required FacilityCategory values', () => {
    expect(FacilityCategory.ACADEMIC_BUILDING).toBe('ACADEMIC_BUILDING');
    expect(FacilityCategory.ADMINISTRATION).toBe('ADMINISTRATION');
    expect(FacilityCategory.DEPARTMENT).toBe('DEPARTMENT');
    expect(FacilityCategory.LAB).toBe('LAB');
    expect(FacilityCategory.LIBRARY).toBe('LIBRARY');
    expect(FacilityCategory.HOSTEL).toBe('HOSTEL');
    expect(FacilityCategory.CANTEEN).toBe('CANTEEN');
    expect(FacilityCategory.SPORTS).toBe('SPORTS');
    expect(FacilityCategory.MEDICAL).toBe('MEDICAL');
    expect(FacilityCategory.PARKING).toBe('PARKING');
    expect(FacilityCategory.FACILITY).toBe('FACILITY');
    expect(FacilityCategory.SERVICE).toBe('SERVICE');
    expect(FacilityCategory.OTHER).toBe('OTHER');
  });

  it('should enforce directory permissions correctly for roles', () => {
    // STUDENT: No directory management
    expect(hasPermission(UserRole.STUDENT, UserPermission.DIRECTORY_CREATE)).toBe(false);
    expect(hasPermission(UserRole.STUDENT, UserPermission.DIRECTORY_EDIT)).toBe(false);
    expect(hasPermission(UserRole.STUDENT, UserPermission.DIRECTORY_DELETE)).toBe(false);

    // CAMPUS_SURVEYOR: No directory management
    expect(hasPermission(UserRole.CAMPUS_SURVEYOR, UserPermission.DIRECTORY_CREATE)).toBe(false);

    // CAMPUS_MANAGER: Has directory management
    expect(hasPermission(UserRole.CAMPUS_MANAGER, UserPermission.DIRECTORY_CREATE)).toBe(true);
    expect(hasPermission(UserRole.CAMPUS_MANAGER, UserPermission.DIRECTORY_EDIT)).toBe(true);
    expect(hasPermission(UserRole.CAMPUS_MANAGER, UserPermission.DIRECTORY_DELETE)).toBe(true);

    // ADMIN: Has directory management
    expect(hasPermission(UserRole.ADMIN, UserPermission.DIRECTORY_CREATE)).toBe(true);
    expect(hasPermission(UserRole.ADMIN, UserPermission.DIRECTORY_EDIT)).toBe(true);
    expect(hasPermission(UserRole.ADMIN, UserPermission.DIRECTORY_DELETE)).toBe(true);
  });
});

describe('Directory DTO Validation Schemas', () => {
  it('should validate a valid createDirectoryFacilityDto', () => {
    const validData = {
      name: 'Central Library Knowledge Resource Centre',
      shortName: 'Central Library',
      code: 'LIB-01',
      category: FacilityCategory.LIBRARY,
      description:
        'Main central university library with reading halls, digital labs, and journal archives.',
      departments: ['Library & Information Science'],
      facilities: ['Digital Library', 'Reading Hall', 'Quiet Study Area'],
      amenities: ['Wi-Fi', 'Air Conditioning', 'Printing Station', 'Restrooms', 'Wheelchair Ramp'],
      contactInfo: {
        email: 'library@charusat.edu.in',
        phone: '+91 2697 265000',
        officeHours: '08:30 - 20:00 (Mon-Sat)',
        website: 'https://charusat.ac.in/library',
      },
      textualGuidance: 'Located opposite CSPIT building, 1st and 2nd floors.',
      buildingId: 'bldg-cspit-001',
      verificationStatus: LocationVerificationStatus.UNVERIFIED,
      source: 'SYNTHETIC_TEST_FIXTURE',
    };

    const parsed = createDirectoryFacilityDtoSchema.parse(validData);
    expect(parsed.name).toBe('Central Library Knowledge Resource Centre');
    expect(parsed.category).toBe(FacilityCategory.LIBRARY);
    expect(parsed.facilities?.length).toBe(3);
    expect(parsed.contactInfo?.email).toBe('library@charusat.edu.in');
  });

  it('should reject invalid createDirectoryFacilityDto (missing name or invalid category)', () => {
    const invalidData = {
      name: 'A', // too short
      category: 'INVALID_CATEGORY',
      description: 'Short',
    };

    const result = createDirectoryFacilityDtoSchema.safeParse(invalidData);
    expect(result.success).toBe(false);
  });

  it('should validate updateDirectoryFacilityDto with partial updates', () => {
    const updateData = {
      name: 'Updated Central Library',
      amenities: ['Wi-Fi', 'Solar Power'],
    };

    const parsed = updateDirectoryFacilityDtoSchema.parse(updateData);
    expect(parsed.name).toBe('Updated Central Library');
    expect(parsed.amenities).toEqual(['Wi-Fi', 'Solar Power']);
  });

  it('should parse query parameters for directory listing', () => {
    const query = {
      q: 'library',
      category: 'LIBRARY',
      page: '2',
      limit: '15',
    };

    const parsed = listDirectoryFacilitiesQuerySchema.parse(query);
    expect(parsed.q).toBe('library');
    expect(parsed.category).toBe(FacilityCategory.LIBRARY);
    expect(parsed.page).toBe(2);
    expect(parsed.limit).toBe(15);
  });
});
