import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { StorageService } from '../services/storage.service';

function isLoginEndpoint(url: string): boolean {
  try {
    const parsed = new URL(url, 'http://localhost');
    return parsed.pathname.endsWith('/auth/login');
  } catch {
    return url.includes('/auth/login');
  }
}

export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  const storageService = inject(StorageService);
  const authService = inject(AuthService);
  const isLoginRequest = isLoginEndpoint(req.url);

  let outgoingReq = req;
  if (!isLoginRequest) {
    const token = storageService.getToken();
    if (token) {
      outgoingReq = req.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`,
        },
      });
    }
  }

  return next(outgoingReq).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401 && !isLoginRequest) {
        authService.logout(true);
      }
      return throwError(() => error);
    }),
  );
};
