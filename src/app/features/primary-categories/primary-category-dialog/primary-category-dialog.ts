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
import { PrimaryCategoryRequest } from '../primary-category.model';
import { PrimaryCategoryService } from '../primary-category.service';

export interface PrimaryCategoryDialogData {
  id?: number | string;
}

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

@Component({
  selector: 'app-primary-category-dialog',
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
  templateUrl: './primary-category-dialog.html',
  styleUrl: './primary-category-dialog.css',
})
export class PrimaryCategoryDialogComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly dialogRef = inject(MatDialogRef<PrimaryCategoryDialogComponent, boolean>);
  private readonly data = inject<PrimaryCategoryDialogData | null>(MAT_DIALOG_DATA, {
    optional: true,
  });
  private readonly primaryCategoryService = inject(PrimaryCategoryService);
  private readonly notification = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly isEditMode = computed(
    () => this.data?.id !== undefined && this.data?.id !== null,
  );
  protected readonly isFetching = signal(false);
  protected readonly isSaving = signal(false);
  private readonly slugManuallyEdited = signal(false);

  protected readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(120)]],
    slug: ['', [Validators.required, Validators.pattern(SLUG_PATTERN)]],
    description: ['', [Validators.maxLength(500)]],
    isActive: [true],
  });

  constructor() {
    this.form.controls.name.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((nameValue) => {
        if (!this.slugManuallyEdited()) {
          this.form.controls.slug.setValue(this.toSlug(nameValue), { emitEvent: false });
        }
      });
  }

  ngOnInit(): void {
    const categoryId = this.data?.id;
    if (categoryId === undefined || categoryId === null) {
      return;
    }

    this.isFetching.set(true);
    this.primaryCategoryService
      .getById(categoryId)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isFetching.set(false)),
      )
      .subscribe({
        next: (category) => {
          this.slugManuallyEdited.set(true);
          this.form.patchValue({
            name: category.name ?? '',
            slug: category.slug ?? '',
            description: category.description ?? '',
            isActive: category.isActive ?? true,
          });
        },
        error: (err: unknown) => {
          const message =
            err instanceof Error && err.message
              ? err.message
              : 'Failed to load primary category details.';
          this.notification.showError(message);
          this.dialogRef.close(false);
        },
      });
  }

  protected onSlugManualInput(): void {
    this.slugManuallyEdited.set(true);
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
    const payload: PrimaryCategoryRequest = {
      name: raw.name.trim(),
      slug: raw.slug.trim().toLowerCase(),
      description: raw.description.trim(),
      isActive: raw.isActive,
    };

    this.isSaving.set(true);
    const categoryId = this.data?.id;
    const request$ =
      categoryId !== undefined && categoryId !== null
        ? this.primaryCategoryService.update(categoryId, payload)
        : this.primaryCategoryService.create(payload);

    request$
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({
        next: (res) => {
          const defaultMsg = this.isEditMode()
            ? 'Primary category updated successfully.'
            : 'Successfully created';
          this.notification.showSuccess(res.message || defaultMsg);
          this.dialogRef.close(true);
        },
        error: (err: unknown) => {
          const message =
            err instanceof Error && err.message
              ? err.message
              : 'Failed to save primary category.';
          this.notification.showError(message);
        },
      });
  }

  private toSlug(value: string): string {
    return value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
  }
}
