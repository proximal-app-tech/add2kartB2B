import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { of } from 'rxjs';
import { NotificationService } from '../../../core/services/notification.service';
import { UserService } from '../user.service';
import { ChangePasswordDialogComponent } from './change-password-dialog';

describe('ChangePasswordDialogComponent', () => {
  it('disables pre-filled userName, enforces new !== old and confirm match, and submits payload', async () => {
    const dialogRefMock = { close: vi.fn() };
    const userServiceMock = {
      changePassword: vi.fn().mockReturnValue(
        of({ statusCode: 200, message: 'Password updated successfully.', response: null }),
      ),
    };

    await TestBed.configureTestingModule({
      imports: [ChangePasswordDialogComponent],
      providers: [
        provideHttpClient(),
        { provide: MatDialogRef, useValue: dialogRefMock },
        { provide: MAT_DIALOG_DATA, useValue: { userName: 'sannila1527@gmail.com' } },
        { provide: UserService, useValue: userServiceMock },
      ],
    }).compileComponents();

    const notification = TestBed.inject(NotificationService);
    const successSpy = vi.spyOn(notification, 'showSuccess').mockImplementation(() => undefined);

    const fixture = TestBed.createComponent(ChangePasswordDialogComponent);
    fixture.detectChanges();

    const component = fixture.componentInstance as unknown as {
      form: {
        invalid: boolean;
        hasError: (err: string) => boolean;
        controls: {
          userName: { disabled: boolean; value: string };
          oldPassword: { setValue: (v: string) => void };
          newPassword: { setValue: (v: string) => void };
          confirmNewPassword: { setValue: (v: string) => void };
        };
      };
      onSubmit: () => void;
    };

    expect(component.form.controls.userName.disabled).toBe(true);
    expect(component.form.controls.userName.value).toBe('sannila1527@gmail.com');

    component.form.controls.oldPassword.setValue('Password@1234');
    component.form.controls.newPassword.setValue('Password@1234');
    expect(component.form.hasError('sameAsOldPassword')).toBe(true);

    component.form.controls.newPassword.setValue('Password@123');
    expect(component.form.hasError('sameAsOldPassword')).toBe(false);

    component.form.controls.confirmNewPassword.setValue('Mismatch@123');
    expect(component.form.hasError('passwordMismatch')).toBe(true);

    component.form.controls.confirmNewPassword.setValue('Password@123');
    expect(component.form.invalid).toBe(false);

    component.onSubmit();

    expect(userServiceMock.changePassword).toHaveBeenCalledWith({
      userName: 'sannila1527@gmail.com',
      oldPassword: 'Password@1234',
      newPassword: 'Password@123',
    });
    expect(successSpy).toHaveBeenCalledWith('Password updated successfully.');
    expect(dialogRefMock.close).toHaveBeenCalledWith(true);
  });
});
