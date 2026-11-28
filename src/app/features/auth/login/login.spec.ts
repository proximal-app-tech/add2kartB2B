import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { LoginComponent } from './login';

describe('LoginComponent', () => {
  let authService: AuthService;
  let notification: NotificationService;
  let router: Router;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [provideRouter([]), provideHttpClient()],
    }).compileComponents();

    authService = TestBed.inject(AuthService);
    notification = TestBed.inject(NotificationService);
    router = TestBed.inject(Router);
  });

  it('validates email and required password', () => {
    const fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance as unknown as {
      loginForm: { invalid: boolean; controls: { userName: { setValue: (v: string) => void }; password: { setValue: (v: string) => void } } };
    };

    expect(component.loginForm.invalid).toBe(true);

    component.loginForm.controls.userName.setValue('invalid-email');
    component.loginForm.controls.password.setValue('Password@123');
    expect(component.loginForm.invalid).toBe(true);

    component.loginForm.controls.userName.setValue('sannila1527@gmail.com');
    expect(component.loginForm.invalid).toBe(false);
  });

  it('calls AuthService.login, shows success toast, and navigates to /dashboard', () => {
    const fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();

    const loginSpy = vi
      .spyOn(authService, 'login')
      .mockReturnValue(of({ message: 'Login successful', response: { jwtToken: 'jwt-123' } }));
    const successSpy = vi.spyOn(notification, 'showSuccess').mockImplementation(() => undefined);
    const navSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const component = fixture.componentInstance as unknown as {
      loginForm: { setValue: (v: { userName: string; password: string }) => void };
      onSubmit: () => void;
    };

    component.loginForm.setValue({
      userName: 'sannila1527@gmail.com',
      password: 'Password@123',
    });
    component.onSubmit();

    expect(loginSpy).toHaveBeenCalledWith({
      userName: 'sannila1527@gmail.com',
      password: 'Password@123',
    });
    expect(successSpy).toHaveBeenCalledWith('Login successful');
    expect(navSpy).toHaveBeenCalledWith(['/dashboard']);
  });

  it('shows error toast when login fails', () => {
    const fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();

    vi.spyOn(authService, 'login').mockReturnValue(
      throwError(() => new Error('Invalid credentials')),
    );
    const errorSpy = vi.spyOn(notification, 'showError').mockImplementation(() => undefined);

    const component = fixture.componentInstance as unknown as {
      loginForm: { setValue: (v: { userName: string; password: string }) => void };
      onSubmit: () => void;
    };

    component.loginForm.setValue({
      userName: 'sannila1527@gmail.com',
      password: 'WrongPassword',
    });
    component.onSubmit();

    expect(errorSpy).toHaveBeenCalledWith('Invalid credentials');
  });
});
