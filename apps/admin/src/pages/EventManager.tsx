import React, { useState, useEffect } from 'react';
import {
  CampusEvent,
  BuildingLocation,
  EventStatus,
  EventVisibility,
  CreateEventDto,
} from '@campusnav/shared';
import { AdminEventApi } from '../services/event.api.js';

interface EventManagerProps {
  authToken: string;
}

export const EventManager: React.FC<EventManagerProps> = ({ authToken }) => {
  // Events State
  const [events, setEvents] = useState<CampusEvent[]>([]);
  const [locations, setLocations] = useState<BuildingLocation[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [selectedEvent, setSelectedEvent] = useState<CampusEvent | null>(null);

  // Form State for Manual Events
  const [formData, setFormData] = useState<CreateEventDto>({
    title: '',
    description: '',
    organizer: '',
    startAt: '',
    endAt: '',
    locationId: '',
    visibility: EventVisibility.PUBLIC,
    status: EventStatus.DRAFT,
  });

  const fetchEventsAndLocations = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [eventsData, locationsData] = await Promise.all([
        AdminEventApi.listEvents(authToken),
        AdminEventApi.listLocations(),
      ]);
      setEvents(eventsData);
      setLocations(locationsData);
      if (locationsData.length > 0 && !formData.locationId) {
        const firstLocation = locationsData[0];
        if (firstLocation) {
          setFormData((prev) => ({ ...prev, locationId: firstLocation.id }));
        }
      }
    } catch (err: unknown) {
      setError((err as Error).message || 'Failed to load data');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchEventsAndLocations();
  }, [authToken]);

  const handleCreateOrUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      if (selectedEvent) {
        await AdminEventApi.updateEvent(selectedEvent.id, formData, authToken);
      } else {
        await AdminEventApi.createEvent(formData, authToken);
      }
      setShowCreateModal(false);
      setSelectedEvent(null);
      await fetchEventsAndLocations();
    } catch (err: unknown) {
      setError((err as Error).message || 'Action failed');
    }
  };

  const handlePublish = async (id: string) => {
    try {
      await AdminEventApi.publishEvent(id, authToken);
      await fetchEventsAndLocations();
    } catch (err: unknown) {
      setError((err as Error).message || 'Failed to publish event');
    }
  };

  const handleUnpublish = async (id: string) => {
    try {
      await AdminEventApi.unpublishEvent(id, authToken);
      await fetchEventsAndLocations();
    } catch (err: unknown) {
      setError((err as Error).message || 'Failed to unpublish event');
    }
  };

  const handleCancel = async (id: string) => {
    try {
      await AdminEventApi.cancelEvent(id, authToken);
      await fetchEventsAndLocations();
    } catch (err: unknown) {
      setError((err as Error).message || 'Failed to cancel event');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this event?')) return;
    try {
      await AdminEventApi.deleteEvent(id, authToken);
      await fetchEventsAndLocations();
    } catch (err: unknown) {
      setError((err as Error).message || 'Failed to delete event');
    }
  };

  const openCreateModal = () => {
    setSelectedEvent(null);
    const firstLoc = locations[0]?.id || '';
    setFormData({
      title: '',
      description: '',
      organizer: '',
      startAt: new Date(Date.now() + 86400000).toISOString().slice(0, 16) + ':00.000Z',
      endAt: new Date(Date.now() + 86400000 + 3600000).toISOString().slice(0, 16) + ':00.000Z',
      locationId: firstLoc,
      visibility: EventVisibility.PUBLIC,
      status: EventStatus.DRAFT,
    });
    setShowCreateModal(true);
  };

  const openEditModal = (event: CampusEvent) => {
    setSelectedEvent(event);
    setFormData({
      title: event.title,
      description: event.description,
      organizer: event.organizer,
      startAt: new Date(event.startAt).toISOString(),
      endAt: new Date(event.endAt).toISOString(),
      locationId: event.locationId,
      visibility: event.visibility,
      status: event.status,
    });
    setShowCreateModal(true);
  };

  return (
    <div>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '1.5rem',
        }}
      >
        <div>
          <h2 style={{ margin: '0 0 0.5rem 0', color: '#0F172A' }}>Campus Events Management</h2>
          <p style={{ margin: 0, color: '#64748B' }}>
            Schedule and publish official university events with verified campus routing.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button
            onClick={openCreateModal}
            style={{
              backgroundColor: '#1E3A8A',
              color: '#FFFFFF',
              border: 'none',
              padding: '0.6rem 1.2rem',
              borderRadius: '6px',
              fontWeight: '600',
              cursor: 'pointer',
            }}
            data-testid="admin-create-event-btn"
          >
            + Create Event
          </button>
        </div>
      </div>

      {error && (
        <div
          style={{
            backgroundColor: '#FEE2E2',
            border: '1px solid #FCA5A5',
            color: '#991B1B',
            padding: '0.75rem 1rem',
            borderRadius: '6px',
            marginBottom: '1rem',
          }}
          data-testid="admin-error-box"
        >
          {error}
        </div>
      )}

      {/* SCHEDULED EVENTS */}
      <>
        {isLoading ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#64748B' }}>
              Loading events...
            </div>
          ) : events.length === 0 ? (
            <div
              style={{
                backgroundColor: '#FFFFFF',
                padding: '3rem',
                textAlign: 'center',
                borderRadius: '8px',
                border: '1px solid #E2E8F0',
              }}
            >
              <h3 style={{ color: '#334155' }}>No events scheduled</h3>
              <p style={{ color: '#64748B' }}>
                Click "+ Create Event" to publish official university events.
              </p>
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
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ backgroundColor: '#F8FAFC', borderBottom: '1px solid #E2E8F0' }}>
                    <th style={{ padding: '0.75rem 1rem', color: '#475569', fontSize: '0.875rem' }}>
                      Title
                    </th>
                    <th style={{ padding: '0.75rem 1rem', color: '#475569', fontSize: '0.875rem' }}>
                      Organizer
                    </th>
                    <th style={{ padding: '0.75rem 1rem', color: '#475569', fontSize: '0.875rem' }}>
                      Venue / Location
                    </th>
                    <th style={{ padding: '0.75rem 1rem', color: '#475569', fontSize: '0.875rem' }}>
                      Date & Time
                    </th>
                    <th style={{ padding: '0.75rem 1rem', color: '#475569', fontSize: '0.875rem' }}>
                      Status
                    </th>
                    <th style={{ padding: '0.75rem 1rem', color: '#475569', fontSize: '0.875rem' }}>
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {events.map((evt) => (
                    <tr
                      key={evt.id}
                      style={{ borderBottom: '1px solid #F1F5F9' }}
                      data-testid={`event-row-${evt.id}`}
                    >
                      <td style={{ padding: '0.75rem 1rem', fontWeight: '600', color: '#0F172A' }}>
                        {evt.title}
                      </td>
                      <td style={{ padding: '0.75rem 1rem', color: '#334155' }}>{evt.organizer}</td>
                      <td style={{ padding: '0.75rem 1rem', color: '#334155' }}>
                        {evt.location ? evt.location.name : evt.locationId}
                        {evt.navigationAvailable ? (
                          <span
                            style={{
                              marginLeft: '0.5rem',
                              backgroundColor: '#DCFCE7',
                              color: '#15803D',
                              fontSize: '0.75rem',
                              padding: '0.2rem 0.4rem',
                              borderRadius: '4px',
                            }}
                          >
                            ✓ Navigable
                          </span>
                        ) : (
                          <span
                            style={{
                              marginLeft: '0.5rem',
                              backgroundColor: '#FEF3C7',
                              color: '#B45309',
                              fontSize: '0.75rem',
                              padding: '0.2rem 0.4rem',
                              borderRadius: '4px',
                            }}
                          >
                            ⚠ No Route
                          </span>
                        )}
                      </td>
                      <td
                        style={{ padding: '0.75rem 1rem', color: '#64748B', fontSize: '0.875rem' }}
                      >
                        {new Date(evt.startAt).toLocaleString()}
                      </td>
                      <td style={{ padding: '0.75rem 1rem' }}>
                        <span
                          style={{
                            padding: '0.25rem 0.5rem',
                            borderRadius: '4px',
                            fontSize: '0.75rem',
                            fontWeight: '700',
                            backgroundColor:
                              evt.status === EventStatus.PUBLISHED
                                ? '#DCFCE7'
                                : evt.status === EventStatus.CANCELLED
                                  ? '#FEE2E2'
                                  : '#E2E8F0',
                            color:
                              evt.status === EventStatus.PUBLISHED
                                ? '#15803D'
                                : evt.status === EventStatus.CANCELLED
                                  ? '#991B1B'
                                  : '#475569',
                          }}
                        >
                          {evt.status}
                        </span>
                      </td>
                      <td style={{ padding: '0.75rem 1rem' }}>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          {evt.status === EventStatus.DRAFT && (
                            <button
                              onClick={() => handlePublish(evt.id)}
                              style={{
                                backgroundColor: '#16A34A',
                                color: '#FFF',
                                border: 'none',
                                padding: '0.3rem 0.6rem',
                                borderRadius: '4px',
                                cursor: 'pointer',
                                fontSize: '0.75rem',
                              }}
                            >
                              Publish
                            </button>
                          )}
                          {evt.status === EventStatus.PUBLISHED && (
                            <button
                              onClick={() => handleUnpublish(evt.id)}
                              style={{
                                backgroundColor: '#64748B',
                                color: '#FFF',
                                border: 'none',
                                padding: '0.3rem 0.6rem',
                                borderRadius: '4px',
                                cursor: 'pointer',
                                fontSize: '0.75rem',
                              }}
                            >
                              Unpublish
                            </button>
                          )}
                          {evt.status !== EventStatus.CANCELLED && (
                            <button
                              onClick={() => handleCancel(evt.id)}
                              style={{
                                backgroundColor: '#CA8A04',
                                color: '#FFF',
                                border: 'none',
                                padding: '0.3rem 0.6rem',
                                borderRadius: '4px',
                                cursor: 'pointer',
                                fontSize: '0.75rem',
                              }}
                            >
                              Cancel
                            </button>
                          )}
                          <button
                            onClick={() => openEditModal(evt)}
                            style={{
                              backgroundColor: '#0284C7',
                              color: '#FFF',
                              border: 'none',
                              padding: '0.3rem 0.6rem',
                              borderRadius: '4px',
                              cursor: 'pointer',
                              fontSize: '0.75rem',
                            }}
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(evt.id)}
                            style={{
                              backgroundColor: '#DC2626',
                              color: '#FFF',
                              border: 'none',
                              padding: '0.3rem 0.6rem',
                              borderRadius: '4px',
                              cursor: 'pointer',
                              fontSize: '0.75rem',
                            }}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
      </>

      {/* Manual Event Modal */}
      {showCreateModal && (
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
              borderRadius: '8px',
              padding: '2rem',
              maxWidth: '500px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
            }}
          >
            <h3 style={{ marginTop: 0, color: '#0F172A' }}>
              {selectedEvent ? 'Edit Event' : 'Create Campus Event'}
            </h3>

            <form onSubmit={handleCreateOrUpdate}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: '600' }}>
                  Title
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.5rem',
                    borderRadius: '4px',
                    border: '1px solid #CBD5E1',
                  }}
                  data-testid="admin-event-title-input"
                />
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: '600' }}>
                  Organizer
                </label>
                <input
                  type="text"
                  required
                  value={formData.organizer}
                  onChange={(e) => setFormData({ ...formData, organizer: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.5rem',
                    borderRadius: '4px',
                    border: '1px solid #CBD5E1',
                  }}
                  data-testid="admin-event-organizer-input"
                />
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: '600' }}>
                  Campus Location / Venue
                </label>
                <select
                  value={formData.locationId}
                  onChange={(e) => setFormData({ ...formData, locationId: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.5rem',
                    borderRadius: '4px',
                    border: '1px solid #CBD5E1',
                  }}
                  data-testid="admin-event-location-select"
                >
                  {locations.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.name} ({loc.code}) - {loc.verificationStatus}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: '600' }}>
                  Start Date & Time (ISO-8601)
                </label>
                <input
                  type="text"
                  required
                  value={formData.startAt}
                  onChange={(e) => setFormData({ ...formData, startAt: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.5rem',
                    borderRadius: '4px',
                    border: '1px solid #CBD5E1',
                  }}
                  placeholder="2026-10-15T09:00:00.000Z"
                  data-testid="admin-event-start-input"
                />
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: '600' }}>
                  End Date & Time (ISO-8601)
                </label>
                <input
                  type="text"
                  required
                  value={formData.endAt}
                  onChange={(e) => setFormData({ ...formData, endAt: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.5rem',
                    borderRadius: '4px',
                    border: '1px solid #CBD5E1',
                  }}
                  placeholder="2026-10-15T18:00:00.000Z"
                  data-testid="admin-event-end-input"
                />
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: '600' }}>
                  Description
                </label>
                <textarea
                  required
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.5rem',
                    borderRadius: '4px',
                    border: '1px solid #CBD5E1',
                  }}
                  data-testid="admin-event-description-input"
                />
              </div>

              <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem' }}>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: '600' }}>
                    Visibility
                  </label>
                  <select
                    value={formData.visibility}
                    onChange={(e) =>
                      setFormData({ ...formData, visibility: e.target.value as EventVisibility })
                    }
                    style={{
                      width: '100%',
                      padding: '0.5rem',
                      borderRadius: '4px',
                      border: '1px solid #CBD5E1',
                    }}
                  >
                    <option value={EventVisibility.PUBLIC}>PUBLIC (All Visitors & Guests)</option>
                    <option value={EventVisibility.STUDENTS_ONLY}>
                      STUDENTS_ONLY (CHARUSAT Enrolled)
                    </option>
                  </select>
                </div>

                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: '600' }}>
                    Status
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) =>
                      setFormData({ ...formData, status: e.target.value as EventStatus })
                    }
                    style={{
                      width: '100%',
                      padding: '0.5rem',
                      borderRadius: '4px',
                      border: '1px solid #CBD5E1',
                    }}
                  >
                    <option value={EventStatus.DRAFT}>DRAFT</option>
                    <option value={EventStatus.PUBLISHED}>PUBLISHED</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  style={{
                    backgroundColor: '#F1F5F9',
                    border: '1px solid #CBD5E1',
                    padding: '0.5rem 1rem',
                    borderRadius: '4px',
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    backgroundColor: '#1E3A8A',
                    color: '#FFF',
                    border: 'none',
                    padding: '0.5rem 1.2rem',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    fontWeight: '600',
                  }}
                  data-testid="admin-save-event-btn"
                >
                  {selectedEvent ? 'Update Event' : 'Save Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
