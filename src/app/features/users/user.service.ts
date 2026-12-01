import { Service, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiResponse } from '../../core/models/api-response.model';
import { ApiService } from '../../core/services/api.service';
import { RawApiResult } from '../../core/services/base-crud.service';
import { AdminUser, ChangePasswordRequest, RegisterUserRequest } from './user.model';

type UserPayload = Partial<AdminUser> & {
  Id?: number | string;
  userId?: number | string;
  UserId?: number | string;
  UserName?: string;
  Email?: string;
  IsActive?: boolean;
  CreatedAt?: string;
};

@Service()
export class UserService {
  private readonly api = inject(ApiService);

  readonly usersEndpoint = '/auth/users';
  readonly registerEndpoint = '/auth/register';
  readonly changePasswordEndpoint = '/auth/changePassword';

  getAll(): Observable<AdminUser[]> {
    return this.api
      .get<RawApiResult<UserPayload[]>>(this.usersEndpoint)
      .pipe(map((res) => (this.extractPayload(res) ?? []).map((item) => this.normalizeUser(item))));
  }

  registerUser(payload: RegisterUserRequest): Observable<ApiResponse<unknown>> {
    return this.api
      .post<RawApiResult<unknown>, RegisterUserRequest>(this.registerEndpoint, payload)
      .pipe(map((res) => this.normalizeMutationResponse(res, 'Successfully created')));
  }

  changePassword(payload: ChangePasswordRequest): Observable<ApiResponse<unknown>> {
    return this.api
      .post<RawApiResult<unknown>, ChangePasswordRequest>(this.changePasswordEndpoint, payload)
      .pipe(map((res) => this.normalizeMutationResponse(res, 'Password updated successfully.')));
  }

  private normalizeUser(item: UserPayload): AdminUser {
    const resolvedId = item.id ?? item.userId ?? item.UserId ?? item.Id ?? '';
    const resolvedUserName = item.userName ?? item.UserName ?? item.email ?? item.Email ?? '';
    const resolvedEmail = item.email ?? item.Email;

    return {
      id: resolvedId,
      userName: resolvedUserName,
      email: resolvedEmail,
      isActive: item.isActive ?? item.IsActive,
      createdAt: item.createdAt ?? item.CreatedAt,
    };
  }

  private extractPayload<TData>(result: RawApiResult<TData>): TData {
    if (this.isApiResponse<TData>(result)) {
      this.assertSuccessStatus(result.statusCode, result.message);
      return result.response;
    }
    return result;
  }

  private normalizeMutationResponse<TData>(
    result: RawApiResult<TData>,
    fallbackMessage: string,
  ): ApiResponse<TData> {
    if (this.isApiResponse<TData>(result)) {
      this.assertSuccessStatus(result.statusCode, result.message);
      return {
        statusCode: result.statusCode ?? 200,
        message: result.message || fallbackMessage,
        response: result.response,
      };
    }

    return {
      statusCode: 200,
      message: fallbackMessage,
      response: result,
    };
  }

  private isApiResponse<TData>(value: unknown): value is ApiResponse<TData> {
    return (
      typeof value === 'object' &&
      value !== null &&
      ('response' in value || 'statusCode' in value)
    );
  }

  private assertSuccessStatus(statusCode: number | undefined, message?: string): void {
    if (typeof statusCode === 'number' && (statusCode < 200 || statusCode >= 300)) {
      throw new Error(message || `Request failed with status code ${statusCode}.`);
    }
  }
}
