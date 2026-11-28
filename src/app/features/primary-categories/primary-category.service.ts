import { Service, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiResponse } from '../../core/models/api-response.model';
import { ApiService } from '../../core/services/api.service';
import { PrimaryCategory, PrimaryCategoryRequest } from './primary-category.model';

type RawApiResult<T> = ApiResponse<T> | T;

@Service()
export class PrimaryCategoryService {
  private readonly api = inject(ApiService);
  private readonly endpoint = '/primaryCategories';

  getAll(): Observable<PrimaryCategory[]> {
    return this.api
      .get<RawApiResult<PrimaryCategory[]>>(this.endpoint)
      .pipe(map((res) => this.extractPayload(res) ?? []));
  }

  getById(id: number | string): Observable<PrimaryCategory> {
    return this.api
      .get<RawApiResult<PrimaryCategory>>(`${this.endpoint}/${id}`)
      .pipe(map((res) => this.extractPayload(res)));
  }

  create(payload: PrimaryCategoryRequest): Observable<ApiResponse<PrimaryCategory | null>> {
    return this.api
      .post<RawApiResult<PrimaryCategory | null>, PrimaryCategoryRequest>(this.endpoint, payload)
      .pipe(map((res) => this.normalizeMutationResponse(res, 'Successfully created')));
  }

  update(
    id: number | string,
    payload: PrimaryCategoryRequest,
  ): Observable<ApiResponse<PrimaryCategory | null>> {
    return this.api
      .put<RawApiResult<PrimaryCategory | null>, PrimaryCategoryRequest>(
        `${this.endpoint}/${id}`,
        payload,
      )
      .pipe(map((res) => this.normalizeMutationResponse(res, 'Successfully updated')));
  }

  delete(id: number | string): Observable<ApiResponse<unknown>> {
    return this.api
      .delete<RawApiResult<unknown>>(`${this.endpoint}/${id}`)
      .pipe(map((res) => this.normalizeMutationResponse(res, 'Successfully deleted')));
  }

  private extractPayload<T>(result: RawApiResult<T>): T {
    if (this.isApiResponse<T>(result)) {
      this.assertSuccessStatus(result.statusCode, result.message);
      return result.response;
    }
    return result;
  }

  private normalizeMutationResponse<T>(
    result: RawApiResult<T>,
    fallbackMessage: string,
  ): ApiResponse<T> {
    if (this.isApiResponse<T>(result)) {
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

  private isApiResponse<T>(value: unknown): value is ApiResponse<T> {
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
