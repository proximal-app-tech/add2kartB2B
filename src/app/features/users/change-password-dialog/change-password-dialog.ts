import { DestroyRef, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { finalize } from 'rxjs';
import { NotificationService } from '../../../core/services/notification.service';
import {
  createGroupErrorMatcher,
  passwordsDifferentValidator,
  passwordsMatchValidator,
  strongPasswordValidator,
} from '../../../shared/utils/password.validators';
import { ChangePasswordRequest } from '../user.model';
import { UserService } from '../user.service';

export interface ChangePasswordDialogData {
  userName?: string;
}

@Component({
  selector: 'app-change-password-dialog',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './change-password-dialog.html',
  styleUrl: './change-password-dialog.css',
})
export class ChangePasswordDialogComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly dialogRef = inject(MatDialogRef<ChangePasswordDialogComponent, boolean>);
  private readonly data = inject<ChangePasswordDialogData | null>(MAT_DIALOG_DATA, {
    optional: true,
  });
  private readonly userService = inject(UserService);
  private readonly notification = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly hideOldPassword = signal(true);
  protected readonly hideNewPassword = signal(true);
  protected readonly hideConfirmPassword = signal(true);
  protected readonly isSubmitting = signal(false);

  protected readonly newPasswordErrorMatcher = createGroupErrorMatcher('sameAsOldPassword');
  protected readonly confirmErrorMatcher = createGroupErrorMatcher('passwordMismatch');

  private readonly initialUserName = (this.data?.userName ?? '').trim();

  protected readonly form = this.fb.group(
    {
      userName: [
        { value: this.initialUserName, disabled: this.initialUserName.length > 0 },
        [Validators.required, Validators.email],
      ],
      oldPassword: ['', [Validators.required]],
      newPassword: ['', [Validators.required, strongPasswordValidator]],
      confirmNewPassword: ['', [Validators.required]],
    },
    {
      validators: [
        passwordsDifferentValidator('oldPassword', 'newPassword'),
        passwordsMatchValidator('newPassword', 'confirmNewPassword'),
      ],
    },
  );

  protected toggleOldPasswordVisibility(): void {
    this.hideOldPassword.update((hidden) => !hidden);
  }

  protected toggleNewPasswordVisibility(): void {
    this.hideNewPassword.update((hidden) => !hidden);
  }

  protected toggleConfirmPasswordVisibility(): void {
    this.hideConfirmPassword.update((hidden) => !hidden);
  }

  protected formatWeakPasswordError(): string {
    const missing = this.form.controls.newPassword.getError('weakPassword')?.missing as
      | string[]
      | undefined;
    if (!missing?.length) {
      return 'Password does not meet complexity requirements.';
    }
    return `Password must include ${missing.join(', ')}.`;
  }

  protected onCancel(): void {
    this.dialogRef.close(false);
  }

  protected onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    if (this.isSubmitting()) {
      return;
    }

    const raw = this.form.getRawValue();
    const payload: ChangePasswordRequest = {
      userName: raw.userName.trim(),
      oldPassword: raw.oldPassword,
      newPassword: raw.newPassword,
    };

    this.isSubmitting.set(true);
    this.userService
      .changePassword(payload)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSubmitting.set(false)),
      )
      .subscribe({
        next: (res) => {
          this.notification.showSuccess(res.message || 'Password updated successfully.');
          this.dialogRef.close(true);
        },
        error: (err: unknown) => {
          const message =
            err instanceof Error && err.message ? err.message : 'Failed to update password.';
          this.notification.showError(message);
        },
      });
  }
}
