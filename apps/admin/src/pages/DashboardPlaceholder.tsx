import React, { useEffect, useState } from 'react';
import {
  EventStatus,
  FacilityCapabilityStatus,
  LocationVerificationStatus,
} from '@campusnav/shared';
import { AdminEventApi } from '../services/event.api.js';
import { AdminDirectoryApi } from '../services/directory.api.js';

interface DashboardProps {
  authToken?: string;
  onSelectTab?: (tab: 'dashboard' | 'events' | 'directory') => void;
}

interface DashboardStats {
  totalBuildings: number;
  verifiedBuildings: number;
  navigableBuildings: number;
  totalFacilities: number;
  needsReviewFacilities: number;
  publishedEvents: number;
  draftEvents: number;
}

export const DashboardPlaceholder: React.FC<DashboardProps> = ({ authToken, onSelectTab }) => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    async function loadStats() {
      setIsLoading(true);
      setError(null);
      try {
        const [locations, events, directory] = await Promise.all([
          AdminEventApi.listLocations(),
          AdminEventApi.listEvents(authToken),
          AdminDirectoryApi.listFacilities(undefined, undefined, authToken),
        ]);

        if (!mounted) return;

        const verifiedBuildings = locations.filter(
          (l) => l.verificationStatus === LocationVerificationStatus.VERIFIED,
        ).length;
        const navigableBuildings = locations.filter(
          (l) =>
            !l.needsReview &&
            (l.capabilityStatus === FacilityCapabilityStatus.REACHABLE_APPROACH ||
              l.capabilityStatus === FacilityCapabilityStatus.REACHABLE_OUTER_WAYPOINT ||
              (l.verificationStatus === LocationVerificationStatus.VERIFIED &&
                (l.exteriorEntranceIds?.length ?? 0) > 0)),
        ).length;

        setStats({
          totalBuildings: locations.length,
          verifiedBuildings,
          navigableBuildings,
          totalFacilities: directory.total,
          needsReviewFacilities: directory.items.filter((f) => f.needsReview).length,
          publishedEvents: events.filter((e) => e.status === EventStatus.PUBLISHED).length,
          draftEvents: events.filter((e) => e.status === EventStatus.DRAFT).length,
        });
      } catch (err: unknown) {
        if (mounted) {
          setError((err as Error).message || 'Unable to load governance metrics.');
        }
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    }

    loadStats();
    return () => {
      mounted = false;
    };
  }, [authToken]);

  return (
    <div>
      <h2>Campus Governance Overview</h2>
      <p style={{ color: '#475569' }}>
        Live overview of campus buildings, navigable destinations, directory facilities, and
        scheduled events.
      </p>

      {error && (
        <div
          style={{
            backgroundColor: '#FEE2E2',
            border: '1px solid #FCA5A5',
            color: '#991B1B',
            padding: '0.75rem 1rem',
            borderRadius: '6px',
            marginTop: '1rem',
          }}
        >
          {error}
        </div>
      )}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '1.5rem',
          marginTop: '1.5rem',
        }}
      >
        <div
          style={{
            padding: '1.5rem',
            backgroundColor: '#FFFFFF',
            borderRadius: '8px',
            borderLeft: '4px solid #16A34A',
            boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
          }}
        >
          <h3 style={{ margin: '0 0 0.5rem 0', color: '#16A34A' }}>Verified Buildings</h3>
          <span style={{ fontSize: '1.75rem', fontWeight: 'bold', color: '#0F172A' }}>
            {isLoading ? '...' : `${stats?.verifiedBuildings ?? 0} / ${stats?.totalBuildings ?? 0}`}
          </span>
          <p style={{ margin: '0.5rem 0 0 0', fontSize: '0.875rem', color: '#64748B' }}>
            {isLoading ? 'Loading metrics...' : `${stats?.navigableBuildings ?? 0} navigable via GIS`}
          </p>
        </div>

        <div
          style={{
            padding: '1.5rem',
            backgroundColor: '#FFFFFF',
            borderRadius: '8px',
            borderLeft: '4px solid #CA8A04',
            boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
          }}
        >
          <h3 style={{ margin: '0 0 0.5rem 0', color: '#CA8A04' }}>Directory Facilities</h3>
          <span style={{ fontSize: '1.75rem', fontWeight: 'bold', color: '#0F172A' }}>
            {isLoading ? '...' : stats?.totalFacilities ?? 0}
          </span>
          <p style={{ margin: '0.5rem 0 0 0', fontSize: '0.875rem', color: '#64748B' }}>
            {isLoading
              ? 'Loading metrics...'
              : `${stats?.needsReviewFacilities ?? 0} flagged for review`}
          </p>
        </div>

        <div
          style={{
            padding: '1.5rem',
            backgroundColor: '#FFFFFF',
            borderRadius: '8px',
            borderLeft: '4px solid #2563EB',
            boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
          }}
        >
          <h3 style={{ margin: '0 0 0.5rem 0', color: '#2563EB' }}>Campus Events</h3>
          <span style={{ fontSize: '1.75rem', fontWeight: 'bold', color: '#0F172A' }}>
            {isLoading ? '...' : stats?.publishedEvents ?? 0}
          </span>
          <p style={{ margin: '0.5rem 0 0 0', fontSize: '0.875rem', color: '#64748B' }}>
            {isLoading ? 'Loading metrics...' : `Published (${stats?.draftEvents ?? 0} drafts)`}
          </p>
        </div>
      </div>

      {onSelectTab && (
        <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
          <button
            onClick={() => onSelectTab('events')}
            style={{
              backgroundColor: '#1E3A8A',
              color: '#FFFFFF',
              border: 'none',
              padding: '0.65rem 1.25rem',
              borderRadius: '6px',
              fontWeight: '600',
              cursor: 'pointer',
            }}
          >
            Manage Campus Events →
          </button>
          <button
            onClick={() => onSelectTab('directory')}
            style={{
              backgroundColor: '#FFFFFF',
              color: '#1E3A8A',
              border: '1px solid #CBD5E1',
              padding: '0.65rem 1.25rem',
              borderRadius: '6px',
              fontWeight: '600',
              cursor: 'pointer',
            }}
          >
            Manage Campus Directory →
          </button>
        </div>
      )}
    </div>
  );
};
