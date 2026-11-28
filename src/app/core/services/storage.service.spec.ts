import { TestBed } from '@angular/core/testing';
import { StorageService } from './storage.service';

function createJwt(payload: Record<string, unknown>): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = btoa(JSON.stringify(payload))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  return `${header}.${body}.signature`;
}

describe('StorageService', () => {
  let service: StorageService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(StorageService);
  });

  it('saves, retrieves, and clears jwtToken', () => {
    service.saveToken('sample-token');
    expect(service.getToken()).toBe('sample-token');

    service.clearToken();
    expect(service.getToken()).toBeNull();
  });

  it('decodes JWT payload and validates exp claim', () => {
    const futureExp = Math.floor(Date.now() / 1000) + 3600;
    const validToken = createJwt({ email: 'sannila1527@gmail.com', exp: futureExp });

    expect(service.decodeToken(validToken)?.email).toBe('sannila1527@gmail.com');
    expect(service.isTokenExpired(validToken)).toBe(false);

    const pastExp = Math.floor(Date.now() / 1000) - 60;
    const expiredToken = createJwt({ email: 'sannila1527@gmail.com', exp: pastExp });
    expect(service.isTokenExpired(expiredToken)).toBe(true);
  });
});
