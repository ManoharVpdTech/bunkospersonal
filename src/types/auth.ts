import { UserRole, AppPlane, BunkOSStatus } from "./common";
import { Permission } from "@/lib/permissions/permissions";

/**
 * Lifecycle state of frontend authentication
 */
export type AuthStatus =
  | "unauthenticated"
  | "authenticating"
  | "authenticated"
  | "logging_out"
  | "error";

/**
 * Strongly typed authenticated user profile
 */
export interface AuthUser {
  id: string;
  dealerId?: string;
  fullName: string;
  email: string;
  phone?: string;
  role: UserRole;
  plane: AppPlane;
  status: BunkOSStatus;
  stationId?: string;
  stationName?: string;
  assignedStations?: string[];
  permissions: Permission[];
  avatarUrl?: string;
  lastActiveAt?: string;
  createdAt: string;
}

/**
 * Token container model
 * Note: Designed to support FastAPI OAuth2 / JWT responses.
 * In production, tokens are ideally managed via secure HttpOnly cookies.
 */
export interface AuthTokens {
  accessToken: string;
  refreshToken?: string;
  tokenType: "Bearer" | string;
  expiresIn?: number;
  expiresAt?: string;
}

/**
 * Active user session structure
 */
export interface AuthSession {
  user: AuthUser;
  tokens?: AuthTokens;
  isAuthenticated: boolean;
  createdAt: string;
  lastActiveAt: string;
}

/**
 * Login payload structure
 */
export interface LoginRequest {
  identifier: string; // Email, username, or phone number
  password: string;
  rememberMe?: boolean;
}

/**
 * Login response structure (FastAPI adapter target)
 */
export interface LoginResponse {
  user: AuthUser;
  tokens?: AuthTokens;
  landingRoute: string;
  message?: string;
}

/**
 * Password reset request structure
 */
export interface ForgotPasswordRequest {
  email: string;
}

/**
 * Password reset response structure
 */
export interface ForgotPasswordResponse {
  success: boolean;
  message: string;
}

/**
 * Error structure for authentication failures
 */
export interface AuthError {
  code: "INVALID_CREDENTIALS" | "USER_INACTIVE" | "NETWORK_ERROR" | "SESSION_EXPIRED" | "UNAUTHORIZED" | "UNKNOWN";
  message: string;
  field?: "identifier" | "password" | "email";
}

/**
 * Complete Authentication State exposed by AuthContext
 */
export interface AuthState {
  status: AuthStatus;
  isAuthenticated: boolean;
  isLoading: boolean;
  user: AuthUser | null;
  role: UserRole | null;
  plane: AppPlane | null;
  error: AuthError | null;
  login: (credentials: LoginRequest) => Promise<LoginResponse>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<AuthSession | null>;
  switchMockUser?: (role: UserRole) => void;
  clearError: () => void;
}
