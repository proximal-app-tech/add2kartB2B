import { Service, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { ApiResponse } from '../models/api-response.model';
import { JwtPayload, LoginRequest, LoginResponse } from '../models/auth.model';
import { ApiService } from './api.service';
import { StorageService } from './storage.service';

@Service()
export class AuthService {
  private readonly api = inject(ApiService);
  private readonly storage = inject(StorageService);
  private readonly router = inject(Router);

  private readonly _token = signal<string | null>(this.loadInitialToken());

  readonly token = this._token.asReadonly();
  readonly isAuthenticated = computed(() => {
    const currentToken = this._token();
    return currentToken !== null && !this.storage.isTokenExpired(currentToken);
  });
  readonly userClaims = computed<JwtPayload | null>(() => {
    const currentToken = this._token();
    return currentToken ? this.storage.decodeToken(currentToken) : null;
  });
  readonly userEmail = computed<string | null>(() => {
    const claims = this.userClaims();
    if (!claims) {
      return null;
    }
    const candidate = claims.email ?? claims.unique_name ?? claims.sub ?? claims.name;
    return typeof candidate === 'string' && candidate.length > 0 ? candidate : null;
  });

  login(credentials: LoginRequest): Observable<ApiResponse<LoginResponse>> {
    return this.api.post<ApiResponse<LoginResponse>, LoginRequest>('/auth/login', credentials).pipe(
      tap((res) => {
        const jwtToken = res?.response?.jwtToken;
        if (!jwtToken) {
          throw new Error('Authentication succeeded, but no token was returned.');
        }
        this.storage.saveToken(jwtToken);
        this._token.set(jwtToken);
      }),
    );
  }

  logout(redirectToLogin = true): void {
    this.storage.clearToken();
    this._token.set(null);
    if (redirectToLogin) {
      void this.router.navigate(['/login']);
    }
  }

  hasValidSession(): boolean {
    const currentToken = this.storage.getToken();
    if (!currentToken || this.storage.isTokenExpired(currentToken)) {
      this.storage.clearToken();
      this._token.set(null);
      return false;
    }

    if (this._token() !== currentToken) {
      this._token.set(currentToken);
    }
    return true;
  }

  private loadInitialToken(): string | null {
    const stored = this.storage.getToken();
    if (!stored || this.storage.isTokenExpired(stored)) {
      this.storage.clearToken();
      return null;
    }
    return stored;
  }
}
