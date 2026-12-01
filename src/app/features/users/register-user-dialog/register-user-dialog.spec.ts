import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { MatDialogRef } from '@angular/material/dialog';
import { of } from 'rxjs';
import { NotificationService } from '../../../core/services/notification.service';
import { UserService } from '../user.service';
import { RegisterUserDialogComponent } from './register-user-dialog';

describe('RegisterUserDialogComponent', () => {
  it('validates email, password complexity, confirmPassword match, and registers without confirmPassword', async () => {
    const dialogRefMock = { close: vi.fn() };
    const userServiceMock = {
      registerUser: vi.fn().mockReturnValue(
        of({ statusCode: 201, message: 'Successfully created', response: null }),
      ),
    };

    await TestBed.configureTestingModule({
      imports: [RegisterUserDialogComponent],
      providers: [
        provideHttpClient(),
        { provide: MatDialogRef, useValue: dialogRefMock },
        { provide: UserService, useValue: userServiceMock },
      ],
    }).compileComponents();

    const notification = TestBed.inject(NotificationService);
    const successSpy = vi.spyOn(notification, 'showSuccess').mockImplementation(() => undefined);

    const fixture = TestBed.createComponent(RegisterUserDialogComponent);
    fixture.detectChanges();

    const component = fixture.componentInstance as unknown as {
      form: {
        invalid: boolean;
        hasError: (err: string) => boolean;
        controls: {
          userName: { setValue: (v: string) => void };
          password: { invalid: boolean; setValue: (v: string) => void };
          confirmPassword: { setValue: (v: string) => void };
        };
      };
      onSubmit: () => void;
    };

    component.form.controls.userName.setValue('sannila1527@gmail.com');
    component.form.controls.password.setValue('weak');
    expect(component.form.controls.password.invalid).toBe(true);

    component.form.controls.password.setValue('Password@123');
    expect(component.form.controls.password.invalid).toBe(false);

    component.form.controls.confirmPassword.setValue('Different@123');
    expect(component.form.hasError('passwordMismatch')).toBe(true);

    component.form.controls.confirmPassword.setValue('Password@123');
    expect(component.form.invalid).toBe(false);

    component.onSubmit();

    expect(userServiceMock.registerUser).toHaveBeenCalledWith({
      userName: 'sannila1527@gmail.com',
      password: 'Password@123',
    });
    expect(successSpy).toHaveBeenCalledWith('Successfully created');
    expect(dialogRefMock.close).toHaveBeenCalledWith(true);
  });
});
