export interface RegisterUserDto {
  email: string;
  password: string;
  fullName: string;
  accessibilityPreference?: boolean;
}

export interface LoginUserDto {
  email: string;
  password: string;
}

export interface RefreshTokenDto {
  refreshToken: string;
}

export interface LogoutDto {
  refreshToken: string;
}

export interface UpdateUserPreferencesDto {
  accessibilityPreference: boolean;
}
