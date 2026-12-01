import { DestroyRef, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { finalize } from 'rxjs';
import { NotificationService } from '../../../core/services/notification.service';
import {
  createGroupErrorMatcher,
  passwordsMatchValidator,
  strongPasswordValidator,
} from '../../../shared/utils/password.validators';
import { RegisterUserRequest } from '../user.model';
import { UserService } from '../user.service';

@Component({
  selector: 'app-register-user-dialog',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './register-user-dialog.html',
  styleUrl: './register-user-dialog.css',
})
export class RegisterUserDialogComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly dialogRef = inject(MatDialogRef<RegisterUserDialogComponent, boolean>);
  private readonly userService = inject(UserService);
  private readonly notification = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly hidePassword = signal(true);
  protected readonly hideConfirmPassword = signal(true);
  protected readonly isSubmitting = signal(false);
  protected readonly confirmErrorMatcher = createGroupErrorMatcher('passwordMismatch');

  protected readonly form = this.fb.group(
    {
      userName: ['', [Validators.required, Validators.email, Validators.maxLength(160)]],
      password: ['', [Validators.required, strongPasswordValidator]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: [passwordsMatchValidator('password', 'confirmPassword')] },
  );

  protected togglePasswordVisibility(): void {
    this.hidePassword.update((hidden) => !hidden);
  }

  protected toggleConfirmPasswordVisibility(): void {
    this.hideConfirmPassword.update((hidden) => !hidden);
  }

  protected formatWeakPasswordError(): string {
    const missing = this.form.controls.password.getError('weakPassword')?.missing as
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
    const payload: RegisterUserRequest = {
      userName: raw.userName.trim(),
      password: raw.password,
    };

    this.isSubmitting.set(true);
    this.userService
      .registerUser(payload)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSubmitting.set(false)),
      )
      .subscribe({
        next: (res) => {
          this.notification.showSuccess(res.message || 'Successfully created');
          this.dialogRef.close(true);
        },
        error: (err: unknown) => {
          const message =
            err instanceof Error && err.message ? err.message : 'Failed to register user.';
          this.notification.showError(message);
        },
      });
  }
}
