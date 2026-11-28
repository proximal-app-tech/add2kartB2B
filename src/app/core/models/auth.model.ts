export interface LoginRequest {
  userName: string;
  password: string;
}

export interface LoginResponse {
  jwtToken: string;
}

export interface JwtPayload {
  sub?: string;
  email?: string;
  unique_name?: string;
  name?: string;
  role?: string | string[];
  exp?: number;
  iat?: number;
  nbf?: number;
  [key: string]: unknown;
}
