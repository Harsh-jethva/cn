import { describe, it, expect } from 'vitest';
import { mobileEnv } from '../src/config/env';

describe('Mobile App Compilation Test', () => {
  it('should load mobile configuration correctly', () => {
    expect(mobileEnv.targetCampus).toBe('CHARUSAT Campus, Changa');
    expect(mobileEnv.apiUrl).toBeDefined();
  });
});
