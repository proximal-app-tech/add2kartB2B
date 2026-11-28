import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';
import { StorageService } from './storage.service';

describe('AuthService', () => {
  let authService: AuthService;
  let storageService: StorageService;
  let httpMock: HttpTestingController;
  let router: Router;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });

    authService = TestBed.inject(AuthService);
    storageService = TestBed.inject(StorageService);
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('posts login credentials and persists jwtToken on success', () => {
    const futureExp = Math.floor(Date.now() / 1000) + 3600;
    const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const payload = btoa(JSON.stringify({ email: 'sannila1527@gmail.com', exp: futureExp }));
    const mockJwt = `${header}.${payload}.sig`;

    let receivedMessage = '';
    authService
      .login({ userName: 'sannila1527@gmail.com', password: 'Password@123' })
      .subscribe((res) => {
        receivedMessage = res.message;
      });

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/auth/login`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      userName: 'sannila1527@gmail.com',
      password: 'Password@123',
    });

    req.flush({
      message: 'Login successful',
      response: { jwtToken: mockJwt },
    });

    expect(receivedMessage).toBe('Login successful');
    expect(storageService.getToken()).toBe(mockJwt);
    expect(authService.isAuthenticated()).toBe(true);
    expect(authService.userEmail()).toBe('sannila1527@gmail.com');
  });

  it('clears token and navigates to /login on logout', () => {
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    storageService.saveToken('token-value');

    authService.logout(true);

    expect(storageService.getToken()).toBeNull();
    expect(authService.isAuthenticated()).toBe(false);
    expect(navigateSpy).toHaveBeenCalledWith(['/login']);
  });
});
