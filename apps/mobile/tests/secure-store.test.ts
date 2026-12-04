import { describe, it, expect, vi } from 'vitest';
import { SecureStoreService } from '../src/services/secure-store.service';
import * as SecureStore from 'expo-secure-store';

vi.mock('expo-secure-store', () => ({
  setItemAsync: vi.fn().mockResolvedValue(undefined),
  getItemAsync: vi.fn().mockResolvedValue('stored_refresh_token_value'),
  deleteItemAsync: vi.fn().mockResolvedValue(undefined),
}));

describe('Mobile Expo SecureStore Credentials Test', () => {
  it('should call Expo SecureStore for encrypted token storage (not AsyncStorage)', async () => {
    await SecureStoreService.setRefreshToken('secret_refresh_token_123');
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith(
      'campusnav_refresh_token_secure',
      'secret_refresh_token_123',
    );

    const retrieved = await SecureStoreService.getRefreshToken();
    expect(retrieved).toBe('stored_refresh_token_value');

    await SecureStoreService.clearAllAuthTokens();
    expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith('campusnav_refresh_token_secure');
  });
});
