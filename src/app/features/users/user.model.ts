export interface AdminUser {
  id: number | string;
  userName: string;
  email?: string;
  isActive?: boolean;
  createdAt?: string;
}

export interface RegisterUserRequest {
  userName: string;
  password: string;
}

export interface ChangePasswordRequest {
  userName: string;
  oldPassword: string;
  newPassword: string;
}
