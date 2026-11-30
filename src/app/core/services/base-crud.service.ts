import { inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiResponse } from '../models/api-response.model';
import { ApiService } from './api.service';

export type RawApiResult<T> = ApiResponse<T> | T;

export abstract class BaseEntityService<T, TRequest = Partial<T>> {
  protected readonly api = inject(ApiService);
  protected abstract readonly endpoint: string;

  getAll(): Observable<T[]> {
    return this.api
      .get<RawApiResult<T[]>>(this.endpoint)
      .pipe(map((res) => this.extractPayload(res) ?? []));
  }

  getById(id: number | string): Observable<T> {
    return this.api
      .get<RawApiResult<T>>(`${this.endpoint}/${id}`)
      .pipe(map((res) => this.extractPayload(res)));
  }

  create(payload: TRequest): Observable<ApiResponse<T | null>> {
    return this.api
      .post<RawApiResult<T | null>, TRequest>(this.endpoint, payload)
      .pipe(map((res) => this.normalizeMutationResponse(res, 'Successfully created')));
  }

  update(id: number | string, payload: TRequest): Observable<ApiResponse<T | null>> {
    return this.api
      .put<RawApiResult<T | null>, TRequest>(`${this.endpoint}/${id}`, payload)
      .pipe(map((res) => this.normalizeMutationResponse(res, 'Successfully updated')));
  }

  protected extractPayload<TData>(result: RawApiResult<TData>): TData {
    if (this.isApiResponse<TData>(result)) {
      this.assertSuccessStatus(result.statusCode, result.message);
      return result.response;
    }
    return result;
  }

  protected normalizeMutationResponse<TData>(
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

export abstract class BaseCrudService<T, TRequest = Partial<T>> extends BaseEntityService<
  T,
  TRequest
> {
  delete(id: number | string): Observable<ApiResponse<unknown>> {
    return this.api
      .delete<RawApiResult<unknown>>(`${this.endpoint}/${id}`)
      .pipe(map((res) => this.normalizeMutationResponse(res, 'Successfully deleted')));
  }
}
