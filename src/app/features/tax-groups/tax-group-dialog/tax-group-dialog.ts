import { DestroyRef, Component, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { finalize } from 'rxjs';
import { NotificationService } from '../../../core/services/notification.service';
import { TaxGroupRequest } from '../tax-group.model';
import { TaxGroupService } from '../tax-group.service';

export interface TaxGroupDialogData {
  id?: number | string;
}

@Component({
  selector: 'app-tax-group-dialog',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSlideToggleModule,
  ],
  templateUrl: './tax-group-dialog.html',
  styleUrl: './tax-group-dialog.css',
})
export class TaxGroupDialogComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly dialogRef = inject(MatDialogRef<TaxGroupDialogComponent, boolean>);
  private readonly data = inject<TaxGroupDialogData | null>(MAT_DIALOG_DATA, {
    optional: true,
  });
  private readonly taxGroupService = inject(TaxGroupService);
  private readonly notification = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly isEditMode = computed(
    () => this.data?.id !== undefined && this.data?.id !== null,
  );
  protected readonly isFetching = signal(false);
  protected readonly isSaving = signal(false);

  protected readonly form = this.fb.group({
    taxCode: ['', [Validators.required, Validators.maxLength(50)]],
    taxName: ['', [Validators.required, Validators.maxLength(120)]],
    isActive: [true],
  });

  ngOnInit(): void {
    const taxGroupId = this.data?.id;
    if (taxGroupId === undefined || taxGroupId === null) {
      return;
    }

    this.isFetching.set(true);
    this.taxGroupService
      .getById(taxGroupId)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isFetching.set(false)),
      )
      .subscribe({
        next: (taxGroup) => {
          this.form.patchValue({
            taxCode: taxGroup.taxCode ?? '',
            taxName: taxGroup.taxName ?? '',
            isActive: taxGroup.isActive ?? true,
          });
        },
        error: (err: unknown) => {
          const message =
            err instanceof Error && err.message ? err.message : 'Failed to load tax group details.';
          this.notification.showError(message);
          this.dialogRef.close(false);
        },
      });
  }

  protected onCancel(): void {
    this.dialogRef.close(false);
  }

  protected onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    if (this.isSaving() || this.isFetching()) {
      return;
    }

    const raw = this.form.getRawValue();
    const payload: TaxGroupRequest = {
      taxCode: raw.taxCode.trim(),
      taxName: raw.taxName.trim(),
      isActive: raw.isActive,
    };

    this.isSaving.set(true);
    const taxGroupId = this.data?.id;
    const request$ =
      taxGroupId !== undefined && taxGroupId !== null
        ? this.taxGroupService.update(taxGroupId, payload)
        : this.taxGroupService.create(payload);

    request$
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({
        next: (res) => {
          const defaultMsg = this.isEditMode()
            ? 'Tax group updated successfully.'
            : 'Successfully created';
          this.notification.showSuccess(res.message || defaultMsg);
          this.dialogRef.close(true);
        },
        error: (err: unknown) => {
          const message =
            err instanceof Error && err.message ? err.message : 'Failed to save tax group.';
          this.notification.showError(message);
        },
      });
  }
}
