import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { UserService } from './user.service';

describe('UserService', () => {
  let service: UserService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(UserService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('exposes getAll, registerUser, and changePassword without a delete method', () => {
    expect('delete' in service).toBe(false);

    service.getAll().subscribe();
    const getAllReq = httpMock.expectOne(`${environment.apiBaseUrl}/auth/users`);
    expect(getAllReq.request.method).toBe('GET');
    getAllReq.flush({ statusCode: 200, message: 'OK', response: [] });

    service
      .registerUser({ userName: 'sannila1527@gmail.com', password: 'Password@123' })
      .subscribe();
    const registerReq = httpMock.expectOne(`${environment.apiBaseUrl}/auth/register`);
    expect(registerReq.request.method).toBe('POST');
    registerReq.flush({ statusCode: 201, message: 'Successfully created', response: null });

    service
      .changePassword({
        userName: 'sannila1527@gmail.com',
        oldPassword: 'Password@1234',
        newPassword: 'Password@123',
      })
      .subscribe();
    const pwdReq = httpMock.expectOne(`${environment.apiBaseUrl}/auth/changePassword`);
    expect(pwdReq.request.method).toBe('POST');
    pwdReq.flush({ statusCode: 200, message: 'Password updated', response: null });
  });

  it('surfaces ASP.NET Identity error arrays clearly', () => {
    let capturedError = '';
    service
      .registerUser({ userName: 'sannila1527@gmail.com', password: 'Password@123' })
      .subscribe({
        error: (err: Error) => {
          capturedError = err.message;
        },
      });

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/auth/register`);
    req.flush(
      [{ code: 'DuplicateUserName', description: "Username 'sannila1527@gmail.com' is already taken." }],
      { status: 400, statusText: 'Bad Request' },
    );

    expect(capturedError).toContain("Username 'sannila1527@gmail.com' is already taken.");
  });
});
