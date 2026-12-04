import React, { useState, useEffect, useCallback } from 'react';
import {
  DirectoryFacility,
  FacilityCategory,
  LocationVerificationStatus,
  CreateDirectoryFacilityDto,
  BuildingLocation,
} from '@campusnav/shared';
import { AdminDirectoryApi } from '../services/directory.api.js';

interface DirectoryManagerProps {
  authToken: string;
}

export const DirectoryManager: React.FC<DirectoryManagerProps> = ({ authToken }) => {
  const [facilities, setFacilities] = useState<DirectoryFacility[]>([]);
  const [locations, setLocations] = useState<BuildingLocation[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingFacility, setEditingFacility] = useState<DirectoryFacility | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);

  // Form Fields
  const [formName, setFormName] = useState<string>('');
  const [formShortName, setFormShortName] = useState<string>('');
  const [formCode, setFormCode] = useState<string>('');
  const [formCategory, setFormCategory] = useState<FacilityCategory>(
    FacilityCategory.ACADEMIC_BUILDING,
  );
  const [formDescription, setFormDescription] = useState<string>('');
  const [formBuildingId, setFormBuildingId] = useState<string>('');
  const [formDepartments, setFormDepartments] = useState<string>('');
  const [formFacilities, setFormFacilities] = useState<string>('');
  const [formAmenities, setFormAmenities] = useState<string>('');
  const [formEmail, setFormEmail] = useState<string>('');
  const [formPhone, setFormPhone] = useState<string>('');
  const [formOfficeHours, setFormOfficeHours] = useState<string>('');
  const [formWebsite, setFormWebsite] = useState<string>('');
  const [formTextualGuidance, setFormTextualGuidance] = useState<string>('');
  const [formSource, setFormSource] = useState<string>('SYNTHETIC_TEST_FIXTURE');

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [facRes, locRes] = await Promise.all([
        AdminDirectoryApi.listFacilities(search, selectedCategory, authToken),
        AdminDirectoryApi.listLocations(),
      ]);
      setFacilities(facRes.items);
      setLocations(locRes);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load directory');
    } finally {
      setLoading(false);
    }
  }, [search, selectedCategory, authToken]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreateModal = () => {
    setEditingFacility(null);
    setFormName('');
    setFormShortName('');
    setFormCode('');
    setFormCategory(FacilityCategory.ACADEMIC_BUILDING);
    setFormDescription('');
    setFormBuildingId(locations[0]?.id || '');
    setFormDepartments('');
    setFormFacilities('');
    setFormAmenities('');
    setFormEmail('');
    setFormPhone('');
    setFormOfficeHours('');
    setFormWebsite('');
    setFormTextualGuidance('');
    setFormSource('SYNTHETIC_TEST_FIXTURE');
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (fac: DirectoryFacility) => {
    setEditingFacility(fac);
    setFormName(fac.name);
    setFormShortName(fac.shortName || '');
    setFormCode(fac.code || '');
    setFormCategory(fac.category);
    setFormDescription(fac.description);
    setFormBuildingId(fac.buildingId || '');
    setFormDepartments((fac.departments || []).join(', '));
    setFormFacilities((fac.facilities || []).join(', '));
    setFormAmenities((fac.amenities || []).join(', '));
    setFormEmail(fac.contactInfo?.email || '');
    setFormPhone(fac.contactInfo?.phone || '');
    setFormOfficeHours(fac.contactInfo?.officeHours || '');
    setFormWebsite(fac.contactInfo?.website || '');
    setFormTextualGuidance(fac.textualGuidance || '');
    setFormSource(fac.source);
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSaveFacility = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);

    try {
      const depts = formDepartments
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const facs = formFacilities
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const amens = formAmenities
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const contactInfo =
        formEmail || formPhone || formOfficeHours || formWebsite
          ? {
              email: formEmail.trim() || undefined,
              phone: formPhone.trim() || undefined,
              officeHours: formOfficeHours.trim() || undefined,
              website: formWebsite.trim() || undefined,
            }
          : undefined;

      if (editingFacility) {
        await AdminDirectoryApi.updateFacility(
          editingFacility.id,
          {
            name: formName.trim(),
            shortName: formShortName.trim() || undefined,
            code: formCode.trim() || undefined,
            category: formCategory,
            description: formDescription.trim(),
            buildingId: formBuildingId || null,
            departments: depts,
            facilities: facs,
            amenities: amens,
            contactInfo,
            textualGuidance: formTextualGuidance.trim() || undefined,
          },
          authToken,
        );
      } else {
        const dto: CreateDirectoryFacilityDto = {
          name: formName.trim(),
          shortName: formShortName.trim() || undefined,
          code: formCode.trim() || undefined,
          category: formCategory,
          description: formDescription.trim(),
          buildingId: formBuildingId || undefined,
          departments: depts,
          facilities: facs,
          amenities: amens,
          contactInfo,
          textualGuidance: formTextualGuidance.trim() || undefined,
          source: formSource,
          verificationStatus: LocationVerificationStatus.UNVERIFIED,
          isActive: true,
        };
        await AdminDirectoryApi.createFacility(dto, authToken);
      }

      setIsModalOpen(false);
      loadData();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Operation failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteFacility = async (id: string) => {
    if (!window.confirm('Are you sure you want to deactivate this facility?')) return;
    try {
      await AdminDirectoryApi.deleteFacility(id, authToken);
      loadData();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to deactivate facility');
    }
  };

  return (
    <div style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '24px',
        }}
      >
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: '800', color: '#0F172A', margin: 0 }}>
            Campus Facilities & Directory Manager
          </h1>
          <p style={{ color: '#64748B', marginTop: '4px', fontSize: '14px' }}>
            Manage authoritative buildings, departments, labs, amenities, and services.
          </p>
        </div>
        <button
          onClick={openCreateModal}
          style={{
            backgroundColor: '#0284C7',
            color: '#FFFFFF',
            border: 'none',
            padding: '10px 18px',
            borderRadius: '6px',
            fontWeight: '600',
            cursor: 'pointer',
          }}
        >
          + Add New Facility
        </button>
      </div>

      {/* Filters Bar */}
      <div
        style={{
          display: 'flex',
          gap: '12px',
          marginBottom: '20px',
          backgroundColor: '#FFFFFF',
          padding: '16px',
          borderRadius: '8px',
          border: '1px solid #E2E8F0',
        }}
      >
        <input
          type="text"
          placeholder="Search facilities, codes, amenities..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            flex: 1,
            padding: '8px 12px',
            borderRadius: '6px',
            border: '1px solid #CBD5E1',
            fontSize: '14px',
          }}
        />
        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          style={{
            padding: '8px 12px',
            borderRadius: '6px',
            border: '1px solid #CBD5E1',
            fontSize: '14px',
            backgroundColor: '#FFFFFF',
          }}
        >
          <option value="ALL">All Categories</option>
          {Object.values(FacilityCategory).map((cat) => (
            <option key={cat} value={cat}>
              {cat.replace(/_/g, ' ')}
            </option>
          ))}
        </select>
      </div>

      {/* Table Section */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px', color: '#64748B' }}>
          Loading facilities...
        </div>
      ) : error ? (
        <div
          style={{
            padding: '16px',
            backgroundColor: '#FEE2E2',
            color: '#991B1B',
            borderRadius: '8px',
          }}
        >
          {error}
        </div>
      ) : facilities.length === 0 ? (
        <div
          style={{
            textAlign: 'center',
            padding: '40px',
            backgroundColor: '#FFFFFF',
            borderRadius: '8px',
            border: '1px solid #E2E8F0',
          }}
        >
          <p style={{ color: '#64748B', margin: 0 }}>No campus facilities match your filters.</p>
        </div>
      ) : (
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '8px',
            border: '1px solid #E2E8F0',
            overflow: 'hidden',
          }}
        >
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              textAlign: 'left',
              fontSize: '14px',
            }}
          >
            <thead>
              <tr
                style={{
                  backgroundColor: '#F8FAFC',
                  borderBottom: '1px solid #E2E8F0',
                  color: '#475569',
                }}
              >
                <th style={{ padding: '12px 16px' }}>Facility Name</th>
                <th style={{ padding: '12px 16px' }}>Category</th>
                <th style={{ padding: '12px 16px' }}>Building</th>
                <th style={{ padding: '12px 16px' }}>Outdoor Nav</th>
                <th style={{ padding: '12px 16px' }}>Status</th>
                <th style={{ padding: '12px 16px', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {facilities.map((fac) => (
                <tr key={fac.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                  <td style={{ padding: '12px 16px' }}>
                    <div style={{ fontWeight: '600', color: '#0F172A' }}>{fac.name}</div>
                    {fac.code && (
                      <div style={{ fontSize: '12px', color: '#64748B' }}>Code: {fac.code}</div>
                    )}
                  </td>
                  <td style={{ padding: '12px 16px', color: '#0284C7', fontWeight: '500' }}>
                    {fac.category.replace(/_/g, ' ')}
                  </td>
                  <td style={{ padding: '12px 16px', color: '#334155' }}>
                    {fac.building ? (
                      fac.building.name
                    ) : (
                      <span style={{ color: '#94A3B8' }}>Unassigned</span>
                    )}
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    {fac.navigationAvailable ? (
                      <span style={{ color: '#16A34A', fontWeight: '600', fontSize: '12px' }}>
                        ✓ Ready
                      </span>
                    ) : (
                      <span style={{ color: '#D97706', fontSize: '12px' }}>⚠️ Unverified</span>
                    )}
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <span
                      style={{
                        padding: '3px 8px',
                        borderRadius: '4px',
                        fontSize: '11px',
                        fontWeight: '700',
                        backgroundColor:
                          fac.verificationStatus === LocationVerificationStatus.VERIFIED
                            ? '#DCFCE7'
                            : '#F1F5F9',
                        color:
                          fac.verificationStatus === LocationVerificationStatus.VERIFIED
                            ? '#15803D'
                            : '#64748B',
                      }}
                    >
                      {fac.verificationStatus}
                    </span>
                  </td>
                  <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                    <button
                      onClick={() => openEditModal(fac)}
                      style={{
                        backgroundColor: '#F1F5F9',
                        border: '1px solid #CBD5E1',
                        padding: '4px 10px',
                        borderRadius: '4px',
                        marginRight: '8px',
                        cursor: 'pointer',
                        fontSize: '12px',
                        fontWeight: '600',
                      }}
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDeleteFacility(fac.id)}
                      style={{
                        backgroundColor: '#FEE2E2',
                        border: '1px solid #FCA5A5',
                        color: '#B91C1C',
                        padding: '4px 10px',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        fontSize: '12px',
                        fontWeight: '600',
                      }}
                    >
                      Deactivate
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.5)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 1000,
          }}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              padding: '24px',
              borderRadius: '12px',
              width: '600px',
              maxHeight: '90vh',
              overflowY: 'auto',
            }}
          >
            <h2
              style={{
                fontSize: '18px',
                fontWeight: '800',
                margin: '0 0 16px 0',
                color: '#0F172A',
              }}
            >
              {editingFacility ? 'Edit Directory Facility' : 'Create Directory Facility'}
            </h2>

            {formError && (
              <div
                style={{
                  backgroundColor: '#FEE2E2',
                  color: '#991B1B',
                  padding: '10px',
                  borderRadius: '6px',
                  marginBottom: '16px',
                  fontSize: '13px',
                }}
              >
                {formError}
              </div>
            )}

            <form onSubmit={handleSaveFacility}>
              <div style={{ marginBottom: '12px' }}>
                <label
                  style={{
                    display: 'block',
                    fontSize: '13px',
                    fontWeight: '600',
                    marginBottom: '4px',
                  }}
                >
                  Facility Name *
                </label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px',
                    borderRadius: '6px',
                    border: '1px solid #CBD5E1',
                  }}
                />
              </div>

              <div style={{ display: 'flex', gap: '12px', marginBottom: '12px' }}>
                <div style={{ flex: 1 }}>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '13px',
                      fontWeight: '600',
                      marginBottom: '4px',
                    }}
                  >
                    Short Name
                  </label>
                  <input
                    type="text"
                    value={formShortName}
                    onChange={(e) => setFormShortName(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '8px',
                      borderRadius: '6px',
                      border: '1px solid #CBD5E1',
                    }}
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '13px',
                      fontWeight: '600',
                      marginBottom: '4px',
                    }}
                  >
                    Facility Code
                  </label>
                  <input
                    type="text"
                    value={formCode}
                    onChange={(e) => setFormCode(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '8px',
                      borderRadius: '6px',
                      border: '1px solid #CBD5E1',
                    }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px', marginBottom: '12px' }}>
                <div style={{ flex: 1 }}>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '13px',
                      fontWeight: '600',
                      marginBottom: '4px',
                    }}
                  >
                    Category *
                  </label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as FacilityCategory)}
                    style={{
                      width: '100%',
                      padding: '8px',
                      borderRadius: '6px',
                      border: '1px solid #CBD5E1',
                      backgroundColor: '#FFF',
                    }}
                  >
                    {Object.values(FacilityCategory).map((cat) => (
                      <option key={cat} value={cat}>
                        {cat.replace(/_/g, ' ')}
                      </option>
                    ))}
                  </select>
                </div>
                <div style={{ flex: 1 }}>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '13px',
                      fontWeight: '600',
                      marginBottom: '4px',
                    }}
                  >
                    Associated Building
                  </label>
                  <select
                    value={formBuildingId}
                    onChange={(e) => setFormBuildingId(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '8px',
                      borderRadius: '6px',
                      border: '1px solid #CBD5E1',
                      backgroundColor: '#FFF',
                    }}
                  >
                    <option value="">No Building Linked</option>
                    {locations.map((bldg) => (
                      <option key={bldg.id} value={bldg.id}>
                        {bldg.name} ({bldg.code})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ marginBottom: '12px' }}>
                <label
                  style={{
                    display: 'block',
                    fontSize: '13px',
                    fontWeight: '600',
                    marginBottom: '4px',
                  }}
                >
                  Description *
                </label>
                <textarea
                  required
                  rows={3}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px',
                    borderRadius: '6px',
                    border: '1px solid #CBD5E1',
                    resize: 'vertical',
                  }}
                />
              </div>

              <div style={{ marginBottom: '12px' }}>
                <label
                  style={{
                    display: 'block',
                    fontSize: '13px',
                    fontWeight: '600',
                    marginBottom: '4px',
                  }}
                >
                  Departments (comma-separated)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Computer Science, Artificial Intelligence"
                  value={formDepartments}
                  onChange={(e) => setFormDepartments(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px',
                    borderRadius: '6px',
                    border: '1px solid #CBD5E1',
                  }}
                />
              </div>

              <div style={{ marginBottom: '12px' }}>
                <label
                  style={{
                    display: 'block',
                    fontSize: '13px',
                    fontWeight: '600',
                    marginBottom: '4px',
                  }}
                >
                  Facilities & Labs (comma-separated)
                </label>
                <input
                  type="text"
                  placeholder="e.g. GPU Cluster, Seminar Hall, Reading Room"
                  value={formFacilities}
                  onChange={(e) => setFormFacilities(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px',
                    borderRadius: '6px',
                    border: '1px solid #CBD5E1',
                  }}
                />
              </div>

              <div style={{ marginBottom: '12px' }}>
                <label
                  style={{
                    display: 'block',
                    fontSize: '13px',
                    fontWeight: '600',
                    marginBottom: '4px',
                  }}
                >
                  Amenities (comma-separated)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Wi-Fi, Air Conditioning, Restrooms"
                  value={formAmenities}
                  onChange={(e) => setFormAmenities(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px',
                    borderRadius: '6px',
                    border: '1px solid #CBD5E1',
                  }}
                />
              </div>

              <div style={{ display: 'flex', gap: '12px', marginBottom: '12px' }}>
                <div style={{ flex: 1 }}>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '13px',
                      fontWeight: '600',
                      marginBottom: '4px',
                    }}
                  >
                    Contact Email
                  </label>
                  <input
                    type="email"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '8px',
                      borderRadius: '6px',
                      border: '1px solid #CBD5E1',
                    }}
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '13px',
                      fontWeight: '600',
                      marginBottom: '4px',
                    }}
                  >
                    Contact Phone
                  </label>
                  <input
                    type="text"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '8px',
                      borderRadius: '6px',
                      border: '1px solid #CBD5E1',
                    }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: '12px' }}>
                <label
                  style={{
                    display: 'block',
                    fontSize: '13px',
                    fontWeight: '600',
                    marginBottom: '4px',
                  }}
                >
                  Textual Location Guidance
                </label>
                <input
                  type="text"
                  placeholder="e.g. Ground Floor, Room 101, Main Wing"
                  value={formTextualGuidance}
                  onChange={(e) => setFormTextualGuidance(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px',
                    borderRadius: '6px',
                    border: '1px solid #CBD5E1',
                  }}
                />
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: '8px',
                  marginTop: '20px',
                }}
              >
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '6px',
                    border: '1px solid #CBD5E1',
                    backgroundColor: '#FFF',
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '6px',
                    border: 'none',
                    backgroundColor: '#0284C7',
                    color: '#FFF',
                    fontWeight: '600',
                    cursor: 'pointer',
                  }}
                >
                  {submitting
                    ? 'Saving...'
                    : editingFacility
                      ? 'Update Facility'
                      : 'Create Facility'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
