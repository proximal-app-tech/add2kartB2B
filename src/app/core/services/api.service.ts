import { HttpClient, HttpErrorResponse, HttpHeaders, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface ApiRequestOptions {
  headers?: HttpHeaders | Record<string, string | string[]>;
  params?: HttpParams | Record<string, string | number | boolean | readonly (string | number | boolean)[]>;
}

@Service()
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiBaseUrl.replace(/\/+$/, '');

  get<T>(endpoint: string, options?: ApiRequestOptions): Observable<T> {
    return this.http
      .get<T>(this.buildUrl(endpoint), options)
      .pipe(catchError((error) => this.handleError(error)));
  }

  post<T, TBody = unknown>(
    endpoint: string,
    body: TBody,
    options?: ApiRequestOptions,
  ): Observable<T> {
    return this.http
      .post<T>(this.buildUrl(endpoint), body, options)
      .pipe(catchError((error) => this.handleError(error)));
  }

  put<T, TBody = unknown>(
    endpoint: string,
    body: TBody,
    options?: ApiRequestOptions,
  ): Observable<T> {
    return this.http
      .put<T>(this.buildUrl(endpoint), body, options)
      .pipe(catchError((error) => this.handleError(error)));
  }

  delete<T>(endpoint: string, options?: ApiRequestOptions): Observable<T> {
    return this.http
      .delete<T>(this.buildUrl(endpoint), options)
      .pipe(catchError((error) => this.handleError(error)));
  }

  private buildUrl(endpoint: string): string {
    const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    return `${this.baseUrl}${normalizedEndpoint}`;
  }

  private handleError(error: unknown): Observable<never> {
    if (error instanceof HttpErrorResponse) {
      const serverMessage = this.extractServerMessage(error);
      return throwError(() => new Error(serverMessage));
    }

    if (error instanceof Error) {
      return throwError(() => error);
    }

    return throwError(() => new Error('An unexpected error occurred.'));
  }

  private extractServerMessage(error: HttpErrorResponse): string {
    if (error.status === 0) {
      return 'Unable to reach the server. Please check your connection and try again.';
    }

    const payload = error.error;
    if (typeof payload === 'string' && payload.trim().length > 0) {
      return payload;
    }

    if (Array.isArray(payload)) {
      const messages = this.extractMessagesFromArray(payload);
      if (messages.length > 0) {
        return messages.join(' ');
      }
    }

    if (payload && typeof payload === 'object') {
      const record = payload as Record<string, unknown>;
      const errorDetails = this.extractErrorsField(record['errors']);
      if (errorDetails) {
        return errorDetails;
      }
      if (typeof record['message'] === 'string' && record['message'].trim().length > 0) {
        return record['message'];
      }
      if (typeof record['title'] === 'string' && record['title'].trim().length > 0) {
        return record['title'];
      }
    }

    return error.message || `Request failed with status ${error.status}.`;
  }

  private extractErrorsField(errors: unknown): string | null {
    if (Array.isArray(errors)) {
      const messages = this.extractMessagesFromArray(errors);
      return messages.length > 0 ? messages.join(' ') : null;
    }

    if (errors && typeof errors === 'object') {
      const values = Object.values(errors as Record<string, unknown>);
      const collected: string[] = [];
      for (const entry of values) {
        if (Array.isArray(entry)) {
          collected.push(...this.extractMessagesFromArray(entry));
        } else if (typeof entry === 'string' && entry.trim().length > 0) {
          collected.push(entry.trim());
        }
      }
      return collected.length > 0 ? collected.join(' ') : null;
    }

    return null;
  }

  private extractMessagesFromArray(items: unknown[]): string[] {
    const messages: string[] = [];
    for (const item of items) {
      if (typeof item === 'string' && item.trim().length > 0) {
        messages.push(item.trim());
      } else if (item && typeof item === 'object') {
        const record = item as Record<string, unknown>;
        const text = record['description'] ?? record['message'] ?? record['errorMessage'];
        if (typeof text === 'string' && text.trim().length > 0) {
          messages.push(text.trim());
        }
      }
    }
    return messages;
  }
}
