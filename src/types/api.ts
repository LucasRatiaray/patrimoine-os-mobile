export type UserRole = 'OWNER' | 'TENANT' | 'ADMIN';
export type UserStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'PENDING';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phoneNumber?: string;
  role: UserRole;
  status: UserStatus;
  isEmailVerified: boolean;
  twoFactorEnabled?: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Réponse de `/auth/login`, `/auth/refresh` et `/auth/magic-link/verify` (en-tête X-Client-Type: mobile). */
export interface TokenResponse {
  accessToken: string;
  refreshToken?: string;
  user?: User;
}

export interface TwoFactorSetup {
  secret: string;
  otpauthUrl: string;
  qrCodeDataUrl: string;
}
