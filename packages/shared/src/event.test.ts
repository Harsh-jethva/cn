import { describe, it, expect } from 'vitest';
import {
  createEventDtoSchema,
  updateEventDtoSchema,
  listEventsQuerySchema,
  EventStatus,
  EventVisibility,
} from './index.js';

describe('Event DTO Validation Schemas', () => {
  it('1. validates valid create event payload', () => {
    const validPayload = {
      title: 'CHARUSAT TechFest 2026',
      description: 'Annual national technological symposium featuring robotics and hackathons.',
      organizer: 'CSPIT Computer Engineering Department',
      startAt: '2026-10-15T09:00:00.000Z',
      endAt: '2026-10-15T17:00:00.000Z',
      locationId: 'cspit-building',
      visibility: EventVisibility.PUBLIC,
      status: EventStatus.DRAFT,
    };

    const parsed = createEventDtoSchema.parse(validPayload);
    expect(parsed.title).toBe('CHARUSAT TechFest 2026');
    expect(parsed.locationId).toBe('cspit-building');
  });

  it('2. rejects create event if endAt is before or equal to startAt', () => {
    const invalidPayload = {
      title: 'Invalid Time Event',
      description: 'Event description test.',
      organizer: 'Organizer',
      startAt: '2026-10-15T17:00:00.000Z',
      endAt: '2026-10-15T09:00:00.000Z',
      locationId: 'cspit-building',
    };

    expect(() => createEventDtoSchema.parse(invalidPayload)).toThrow(
      /endAt must be strictly after startAt/,
    );
  });

  it('3. rejects short titles or missing required locationId', () => {
    expect(() =>
      createEventDtoSchema.parse({
        title: 'AB',
        description: 'Short',
        organizer: 'Org',
        startAt: '2026-10-15T09:00:00.000Z',
        endAt: '2026-10-15T10:00:00.000Z',
        locationId: '',
      }),
    ).toThrow();
  });

  it('4. validates partial updates and query filters', () => {
    const validUpdate = {
      title: 'Updated TechFest Title',
      status: EventStatus.PUBLISHED,
    };
    expect(updateEventDtoSchema.parse(validUpdate).title).toBe('Updated TechFest Title');

    const query = listEventsQuerySchema.parse({
      search: 'TechFest',
      upcoming: 'true',
      limit: '25',
    });
    expect(query.upcoming).toBe(true);
    expect(query.limit).toBe(25);
  });
});
