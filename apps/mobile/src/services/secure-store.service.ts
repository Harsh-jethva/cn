import * as SecureStore from 'expo-secure-store';

const REFRESH_TOKEN_KEY = 'campusnav_refresh_token_secure';
const ACCESS_TOKEN_KEY = 'campusnav_access_token_secure';

/**
 * Mobile Secure Credential Storage Service.
 * Uses native Android EncryptedSharedPreferences / iOS Keychain via Expo SecureStore.
 * AsyncStorage is NEVER used for credentials.
 */
export const SecureStoreService = {
  async setRefreshToken(token: string): Promise<void> {
    await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, token);
  },

  async getRefreshToken(): Promise<string | null> {
    return await SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
  },

  async deleteRefreshToken(): Promise<void> {
    await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
  },

  async setAccessToken(token: string): Promise<void> {
    await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, token);
  },

  async getAccessToken(): Promise<string | null> {
    return await SecureStore.getItemAsync(ACCESS_TOKEN_KEY);
  },

  async deleteAccessToken(): Promise<void> {
    await SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY);
  },

  async clearAllAuthTokens(): Promise<void> {
    await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
    await SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY);
  },
};
