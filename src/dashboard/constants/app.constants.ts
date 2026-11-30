// API Configuration (use API_BASE_URL from lib/api/config.ts instead)
export const API_CONFIG = {
  TIMEOUT: 30000, // 30 seconds
  VERSION: process.env.NEXT_PUBLIC_API_VERSION || 'v1',
} as const;

// Auth Configuration
export const AUTH_CONFIG = {
  TOKEN_KEY: 'authToken',
  USER_KEY: 'user',
  TOKEN_EXPIRY: '24h',
  REFRESH_INTERVAL: 5 * 60 * 1000, // 5 minutes
  LOGOUT_FLAG_KEY: 'auth-logout',
} as const;

// Routes
export const ROUTES = {
  AUTH: {
    LOGIN: '/login',
    REGISTER: '/register',
    FORGOT_PASSWORD: '/forgot-password',
    RESET_PASSWORD: '/reset-password',
  },
  DASHBOARD: {
    HOME: '/dashboard',
    ROLES: '/dashboard/roles',
    PERMISSIONS: '/dashboard/permissions',
    USERS: '/dashboard/users',
  },
} as const;

// API Endpoints
export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: '/api/v1/auth/login',
    REGISTER: '/api/v1/auth/register',
    LOGOUT: '/api/v1/auth/logout',
    FORGOT_PASSWORD: '/api/v1/auth/forgot-password',
    RESET_PASSWORD: '/api/v1/auth/reset-password',
  },
  ROLES: {
    LIST: '/api/v1/roles',
    CREATE: '/api/v1/roles',
    UPDATE: (id: string) => `/roles/${id}`,
    DELETE: (id: string) => `/roles/${id}`,
    GET: (id: string) => `/roles/${id}`,
  },
  PERMISSIONS: {
    LIST: '/api/v1/permissions',
    CREATE: '/api/v1/permissions',
    UPDATE: (id: string) => `/permissions/${id}`,
    DELETE: (id: string) => `/permissions/${id}`,
    GET: (id: string) => `/permissions/${id}`,
  },
} as const;

// Validation Rules
export const VALIDATION = {
  PASSWORD: {
    MIN_LENGTH: 8,
    PATTERNS: {
      LOWERCASE: /[a-z]/,
      UPPERCASE: /[A-Z]/,
      NUMBER: /\d/,
      SPECIAL: /[^a-zA-Z0-9]/,
    },
  },
  EMAIL: {
    PATTERN: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  },
  NAME: {
    MIN_LENGTH: 2,
  },
} as const;

// Error Messages
export const ERROR_MESSAGES = {
  NETWORK: 'Network error. Please check your connection.',
  UNAUTHORIZED: 'Unauthorized. Please log in again.',
  FORBIDDEN: 'You do not have permission to perform this action.',
  NOT_FOUND: 'The requested resource was not found.',
  SERVER_ERROR: 'Server error. Please try again later.',
  VALIDATION_ERROR: 'Please check your input and try again.',
  TOKEN_EXPIRED: 'Your session has expired. Please log in again.',
} as const;

// Success Messages
export const SUCCESS_MESSAGES = {
  LOGIN: 'Logged in successfully',
  REGISTER: 'Registration successful',
  LOGOUT: 'Logged out successfully',
  PASSWORD_RESET: 'Password reset successfully',
  CREATE: 'Created successfully',
  UPDATE: 'Updated successfully',
  DELETE: 'Deleted successfully',
} as const;

// HTTP Status Codes
export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL_ERROR: 500,
} as const;

// Permissions
export const PERMISSIONS = {
  USERS: {
    VIEW: 'users.view',
    CREATE: 'users.create',
    EDIT: 'users.edit',
    DELETE: 'users.delete',
  },
  ROLES: {
    VIEW: 'roles.view',
    CREATE: 'roles.create',
    EDIT: 'roles.edit',
    DELETE: 'roles.delete',
    ASSIGN_PERMISSIONS: 'roles.assignPermissions',
  },
  PERMISSIONS: {
    VIEW: 'permissions.view',
    CREATE: 'permissions.create',
    EDIT: 'permissions.edit',
    DELETE: 'permissions.delete',
  },
} as const;
