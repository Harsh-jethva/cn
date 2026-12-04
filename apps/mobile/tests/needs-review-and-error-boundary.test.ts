import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, vi, afterEach } from 'vitest';

vi.mock('react-native', () => ({
  View: 'View',
  Text: 'Text',
  StyleSheet: { create: (s: unknown) => s },
  TouchableOpacity: 'TouchableOpacity',
}));

import { getItemNavigationStatus } from '../src/utils/navigation-eligibility';
import { ErrorBoundary } from '../src/components/ErrorBoundary';

describe('Needs-Review, No-Building-Linked & ErrorBoundary Safety', () => {
  const originalDev = (globalThis as Record<string, unknown>).__DEV__;

  afterEach(() => {
    (globalThis as Record<string, unknown>).__DEV__ = originalDev;
    vi.restoreAllMocks();
  });

  it('1. getItemNavigationStatus blocks navigation for needsReview and no-building-linked items', () => {
    const needsReview = getItemNavigationStatus({
      needsReview: true,
      hasBuildingLink: true,
      navigationAvailable: true,
    });
    expect(needsReview.canNavigate).toBe(false);
    expect(needsReview.badgeLabel).toBe('Needs review');

    const noBuilding = getItemNavigationStatus({
      needsReview: false,
      hasBuildingLink: false,
      navigationAvailable: true,
    });
    expect(noBuilding.canNavigate).toBe(false);
    expect(noBuilding.badgeLabel).toBe('No building linked');

    const ready = getItemNavigationStatus({
      needsReview: false,
      hasBuildingLink: true,
      navigationAvailable: true,
    });
    expect(ready.canNavigate).toBe(true);
    expect(ready.badgeLabel).toBeNull();
  });

  it('2. SearchScreen, LocationDetailScreen, and EventListScreen wire getItemNavigationStatus and display Needs review / No building linked', () => {
    const screens = [
      'SearchScreen.tsx',
      'LocationDetailScreen.tsx',
      'EventListScreen.tsx',
    ];
    for (const file of screens) {
      const src = fs.readFileSync(path.resolve(__dirname, `../src/screens/${file}`), 'utf8');
      expect(src).toContain('getItemNavigationStatus');
      expect(src).toContain('Needs review');
      expect(src).toContain('No building linked');
    }
  });

  it('3. ErrorBoundary does NOT log error details or render error.message when __DEV__ is false', () => {
    (globalThis as Record<string, unknown>).__DEV__ = false;
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const boundary = new ErrorBoundary({ children: null });
    const sensitiveError = new Error('Token=secret123 lat=22.5996 lon=72.8205');
    boundary.state = { hasError: true, error: sensitiveError };

    boundary.componentDidCatch(sensitiveError, { componentStack: '' });
    expect(errorSpy).not.toHaveBeenCalled();

    const tree = JSON.stringify(boundary.render());
    expect(tree).not.toContain('secret123');
    expect(tree).not.toContain('22.5996');
    expect(tree).toContain('An unexpected error occurred in CampusNav.');
  });

  it('4. ErrorBoundary logs uncaught errors only when __DEV__ is true', () => {
    (globalThis as Record<string, unknown>).__DEV__ = true;
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const boundary = new ErrorBoundary({ children: null });
    const devError = new Error('Dev UI crash');
    boundary.componentDidCatch(devError, { componentStack: 'at Test' });

    expect(errorSpy).toHaveBeenCalledTimes(1);
  });
});
