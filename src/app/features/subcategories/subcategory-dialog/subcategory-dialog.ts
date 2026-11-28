import { DestroyRef, Component, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { finalize, forkJoin } from 'rxjs';
import { NotificationService } from '../../../core/services/notification.service';
import { SLUG_PATTERN, toSlug } from '../../../shared/utils/slug.util';
import { PrimaryCategory } from '../../primary-categories/primary-category.model';
import { PrimaryCategoryService } from '../../primary-categories/primary-category.service';
import { SubcategoryRequest } from '../subcategory.model';
import { SubcategoryService } from '../subcategory.service';

export interface SubcategoryDialogData {
  id?: number | string;
}

@Component({
  selector: 'app-subcategory-dialog',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    MatSlideToggleModule,
  ],
  templateUrl: './subcategory-dialog.html',
  styleUrl: './subcategory-dialog.css',
})
export class SubcategoryDialogComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly dialogRef = inject(MatDialogRef<SubcategoryDialogComponent, boolean>);
  private readonly data = inject<SubcategoryDialogData | null>(MAT_DIALOG_DATA, {
    optional: true,
  });
  private readonly primaryCategoryService = inject(PrimaryCategoryService);
  private readonly subcategoryService = inject(SubcategoryService);
  private readonly notification = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly isEditMode = computed(
    () => this.data?.id !== undefined && this.data?.id !== null,
  );
  protected readonly isFetching = signal(false);
  protected readonly isSaving = signal(false);
  protected readonly primaryCategories = signal<readonly PrimaryCategory[]>([]);
  private readonly slugManuallyEdited = signal(false);

  protected readonly form = this.fb.group({
    primaryCategoryId: this.fb.control<number | string | null>(null, [Validators.required]),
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
          this.form.controls.slug.setValue(toSlug(nameValue), { emitEvent: false });
        }
      });
  }

  ngOnInit(): void {
    const subcategoryId = this.data?.id;
    this.isFetching.set(true);

    if (subcategoryId !== undefined && subcategoryId !== null) {
      forkJoin({
        categories: this.primaryCategoryService.getAll(),
        subcategory: this.subcategoryService.getById(subcategoryId),
      })
        .pipe(
          takeUntilDestroyed(this.destroyRef),
          finalize(() => this.isFetching.set(false)),
        )
        .subscribe({
          next: ({ categories, subcategory }) => {
            this.primaryCategories.set(
              categories.filter((c) => c.isActive || c.id === subcategory.primaryCategoryId),
            );
            this.slugManuallyEdited.set(true);
            this.form.patchValue({
              primaryCategoryId: subcategory.primaryCategoryId,
              name: subcategory.name ?? '',
              slug: subcategory.slug ?? '',
              description: subcategory.description ?? '',
              isActive: subcategory.isActive ?? true,
            });
          },
          error: (err: unknown) => {
            const message =
              err instanceof Error && err.message
                ? err.message
                : 'Failed to load subcategory details.';
            this.notification.showError(message);
            this.dialogRef.close(false);
          },
        });
      return;
    }

    this.primaryCategoryService
      .getAll()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isFetching.set(false)),
      )
      .subscribe({
        next: (categories) => {
          this.primaryCategories.set(categories.filter((c) => c.isActive));
        },
        error: (err: unknown) => {
          const message =
            err instanceof Error && err.message
              ? err.message
              : 'Failed to load primary categories.';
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
    if (raw.primaryCategoryId === null) {
      this.form.controls.primaryCategoryId.markAsTouched();
      return;
    }

    const payload: SubcategoryRequest = {
      primaryCategoryId: raw.primaryCategoryId,
      name: raw.name.trim(),
      slug: raw.slug.trim().toLowerCase(),
      description: raw.description.trim(),
      isActive: raw.isActive,
    };

    this.isSaving.set(true);
    const subcategoryId = this.data?.id;
    const request$ =
      subcategoryId !== undefined && subcategoryId !== null
        ? this.subcategoryService.update(subcategoryId, payload)
        : this.subcategoryService.create(payload);

    request$
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({
        next: (res) => {
          const defaultMsg = this.isEditMode()
            ? 'Subcategory updated successfully.'
            : 'Successfully created';
          this.notification.showSuccess(res.message || defaultMsg);
          this.dialogRef.close(true);
        },
        error: (err: unknown) => {
          const message =
            err instanceof Error && err.message ? err.message : 'Failed to save subcategory.';
          this.notification.showError(message);
        },
      });
  }
}
