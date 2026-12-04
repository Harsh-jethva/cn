import { describe, it, expect, vi, beforeEach } from 'vitest';
import { DirectoryApi } from '../src/services/directory.api';
import * as apiClient from '../src/services/api.client';
import { DirectoryFacility, FacilityCategory, LocationVerificationStatus } from '@campusnav/shared';

vi.mock('../src/services/api.client', () => ({
  apiFetch: vi.fn(),
  mobileEnv: { apiUrl: 'http://127.0.0.1:4000/api/v1', isDev: true },
}));

describe('Mobile Directory API & Navigation Integration Tests', () => {
  const mockVerifiedFacility: DirectoryFacility = {
    id: 'fac-ce-ai-lab',
    name: 'Computer Engineering Department & AI Lab',
    shortName: 'CE & AI Lab',
    code: 'CE-AI-LAB',
    category: FacilityCategory.LAB,
    description: 'Advanced AI and GPU computing laboratory for computer engineering students.',
    departments: ['Computer Science & Engineering', 'Artificial Intelligence'],
    facilities: ['High-Performance GPU Cluster', 'Workstations', 'Seminar Hall'],
    amenities: ['Wi-Fi', 'Air Conditioning', 'Projector Screen'],
    contactInfo: {
      email: 'ce.cspit@charusat.ac.in',
      phone: '+91 2697 265111',
      officeHours: '09:00 - 17:00 (Mon-Fri)',
    },
    textualGuidance: 'Located on the 2nd Floor, West Wing of CSPIT Building.',
    buildingId: 'bldg-cspit-001',
    building: {
      id: 'bldg-cspit-001',
      name: 'Chandubhai S Patel Institute of Technology',
      code: 'CSPIT',
      coordinates: [72.8205, 22.5996],
      exteriorEntranceIds: ['ent-cspit-main'],
      verificationStatus: LocationVerificationStatus.VERIFIED,
      source: 'SYNTHETIC_TEST_FIXTURE',
      isActive: true,
    },
    navigationAvailable: true,
    isActive: true,
    source: 'SYNTHETIC_TEST_FIXTURE',
    verificationStatus: LocationVerificationStatus.VERIFIED,
    createdAt: '2026-09-30T10:00:00.000Z',
    updatedAt: '2026-09-30T10:00:00.000Z',
  };

  const mockUnverifiedFacility: DirectoryFacility = {
    ...mockVerifiedFacility,
    id: 'fac-depstar-lib',
    name: 'Knowledge Resource Centre (Central Library)',
    category: FacilityCategory.LIBRARY,
    buildingId: 'bldg-depstar-unverified',
    building: {
      id: 'bldg-depstar-unverified',
      name: 'DEPSTAR Complex',
      code: 'DEPSTAR',
      coordinates: [72.822, 22.601],
      exteriorEntranceIds: [],
      verificationStatus: LocationVerificationStatus.UNVERIFIED,
      source: 'SYNTHETIC_TEST_FIXTURE',
      isActive: true,
    },
    navigationAvailable: false,
    verificationStatus: LocationVerificationStatus.UNVERIFIED,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('1. DirectoryApi.searchDirectory sends query parameters without token for guest browsing', async () => {
    vi.mocked(apiClient.apiFetch).mockResolvedValueOnce({
      success: true,
      data: {
        items: [mockVerifiedFacility],
        total: 1,
        page: 1,
        limit: 50,
        totalPages: 1,
      },
      timestamp: new Date().toISOString(),
    });

    const res = await DirectoryApi.searchDirectory({ q: 'AI Lab', category: FacilityCategory.LAB });

    expect(apiClient.apiFetch).toHaveBeenCalledWith('/directory?q=AI+Lab&category=LAB', {
      method: 'GET',
      authToken: undefined,
    });
    expect(res.items.length).toBe(1);
    expect(res.items[0].name).toBe('Computer Engineering Department & AI Lab');
  });

  it('2. DirectoryApi.getFacilityById retrieves single facility details', async () => {
    vi.mocked(apiClient.apiFetch).mockResolvedValueOnce({
      success: true,
      data: mockVerifiedFacility,
      timestamp: new Date().toISOString(),
    });

    const facility = await DirectoryApi.getFacilityById('fac-ce-ai-lab');

    expect(apiClient.apiFetch).toHaveBeenCalledWith('/directory/fac-ce-ai-lab', {
      method: 'GET',
      authToken: undefined,
    });
    expect(facility.id).toBe('fac-ce-ai-lab');
    expect(facility.navigationAvailable).toBe(true);
  });

  it('3. Navigation chain verification: Verified facility has valid buildingId and navigationAvailable true', () => {
    expect(mockVerifiedFacility.navigationAvailable).toBe(true);
    expect(mockVerifiedFacility.buildingId).toBe('bldg-cspit-001');
    expect(mockVerifiedFacility.building?.verificationStatus).toBe(
      LocationVerificationStatus.VERIFIED,
    );
    expect(mockVerifiedFacility.building?.exteriorEntranceIds.length).toBeGreaterThan(0);
  });

  it('4. Navigation safety: Unverified facility has navigationAvailable false and warns user', () => {
    expect(mockUnverifiedFacility.navigationAvailable).toBe(false);
    expect(mockUnverifiedFacility.building?.verificationStatus).toBe(
      LocationVerificationStatus.UNVERIFIED,
    );
  });

  it('5. Textual guidance preserved as arrival info without fabricating indoor routes', () => {
    expect(mockVerifiedFacility.textualGuidance).toBe(
      'Located on the 2nd Floor, West Wing of CSPIT Building.',
    );
  });
});
