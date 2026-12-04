import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AdminDirectoryApi } from '../src/services/directory.api';
import { DirectoryFacility, FacilityCategory, LocationVerificationStatus } from '@campusnav/shared';

describe('Admin Directory API Client Tests', () => {
  const mockFacility: DirectoryFacility = {
    id: 'fac-admin-test',
    name: 'Admin Complex & Boardroom',
    shortName: 'Boardroom',
    code: 'ADMIN-01',
    category: FacilityCategory.ADMINISTRATION,
    description: 'Executive conference room and administrative offices.',
    departments: ['Provost Office', 'Registrar'],
    facilities: ['Conference Room', 'Reception Area'],
    amenities: ['Wi-Fi', 'Audio-Visual System'],
    contactInfo: {
      email: 'admin.office@charusat.ac.in',
      phone: '+91 2697 265001',
    },
    buildingId: 'bldg-cspit-001',
    navigationAvailable: true,
    isActive: true,
    source: 'SYNTHETIC_TEST_FIXTURE',
    verificationStatus: LocationVerificationStatus.UNVERIFIED,
    createdAt: '2026-09-30T10:00:00.000Z',
    updatedAt: '2026-09-30T10:00:00.000Z',
  };

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('1. AdminDirectoryApi.listFacilities sends Authorization header and params', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        data: {
          items: [mockFacility],
          total: 1,
          page: 1,
          limit: 100,
          totalPages: 1,
        },
      }),
    } as Response);

    const res = await AdminDirectoryApi.listFacilities(
      'Boardroom',
      FacilityCategory.ADMINISTRATION,
      'test-admin-token',
    );

    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining('/api/v1/directory?q=Boardroom&category=ADMINISTRATION&limit=100'),
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer test-admin-token',
        }),
      }),
    );
    expect(res.items.length).toBe(1);
    expect(res.items[0].name).toBe('Admin Complex & Boardroom');
  });

  it('2. AdminDirectoryApi.createFacility sends POST with payload and auth token', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        data: mockFacility,
      }),
    } as Response);

    const created = await AdminDirectoryApi.createFacility(
      {
        name: 'Admin Complex & Boardroom',
        category: FacilityCategory.ADMINISTRATION,
        description: 'Executive conference room and administrative offices.',
        source: 'SYNTHETIC_TEST_FIXTURE',
      },
      'test-admin-token',
    );

    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/v1/directory',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          Authorization: 'Bearer test-admin-token',
        }),
      }),
    );
    expect(created.id).toBe('fac-admin-test');
  });
});
