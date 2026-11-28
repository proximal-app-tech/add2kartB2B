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
import { Subcategory } from '../../subcategories/subcategory.model';
import { SubcategoryService } from '../../subcategories/subcategory.service';
import { ProductCategoryRequest } from '../product-category.model';
import { ProductCategoryService } from '../product-category.service';

export interface ProductCategoryDialogData {
  id?: number | string;
}

@Component({
  selector: 'app-product-category-dialog',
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
  templateUrl: './product-category-dialog.html',
  styleUrl: './product-category-dialog.css',
})
export class ProductCategoryDialogComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly dialogRef = inject(MatDialogRef<ProductCategoryDialogComponent, boolean>);
  private readonly data = inject<ProductCategoryDialogData | null>(MAT_DIALOG_DATA, {
    optional: true,
  });
  private readonly primaryCategoryService = inject(PrimaryCategoryService);
  private readonly subcategoryService = inject(SubcategoryService);
  private readonly productCategoryService = inject(ProductCategoryService);
  private readonly notification = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly isEditMode = computed(
    () => this.data?.id !== undefined && this.data?.id !== null,
  );
  protected readonly isFetching = signal(false);
  protected readonly isSaving = signal(false);
  private readonly slugManuallyEdited = signal(false);

  protected readonly primaryCategories = signal<readonly PrimaryCategory[]>([]);
  protected readonly allSubcategories = signal<readonly Subcategory[]>([]);
  protected readonly selectedPrimaryCategoryId = signal<number | string | null>(null);

  protected readonly filteredSubcategories = computed(() => {
    const primaryId = this.selectedPrimaryCategoryId();
    const subcategories = this.allSubcategories();
    if (primaryId === null || primaryId === '') {
      return subcategories;
    }
    return subcategories.filter((sub) => String(sub.primaryCategoryId) === String(primaryId));
  });

  protected readonly form = this.fb.group({
    subcategoryId: this.fb.control<number | string | null>(null, [Validators.required]),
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
    const productCategoryId = this.data?.id;
    this.isFetching.set(true);

    if (productCategoryId !== undefined && productCategoryId !== null) {
      forkJoin({
        categories: this.primaryCategoryService.getAll(),
        subcategories: this.subcategoryService.getAll(),
        productCategory: this.productCategoryService.getById(productCategoryId),
      })
        .pipe(
          takeUntilDestroyed(this.destroyRef),
          finalize(() => this.isFetching.set(false)),
        )
        .subscribe({
          next: ({ categories, subcategories, productCategory }) => {
            const matchedSub = subcategories.find(
              (s) => String(s.id) === String(productCategory.subcategoryId),
            );
            const inferredPrimaryId =
              productCategory.primaryCategoryId ?? matchedSub?.primaryCategoryId ?? null;

            this.primaryCategories.set(
              categories.filter(
                (c) => c.isActive || (inferredPrimaryId !== null && String(c.id) === String(inferredPrimaryId)),
              ),
            );
            this.allSubcategories.set(
              subcategories.filter(
                (s) => s.isActive || String(s.id) === String(productCategory.subcategoryId),
              ),
            );
            this.selectedPrimaryCategoryId.set(inferredPrimaryId);
            this.slugManuallyEdited.set(true);
            this.form.patchValue({
              subcategoryId: productCategory.subcategoryId,
              name: productCategory.name ?? '',
              slug: productCategory.slug ?? '',
              description: productCategory.description ?? '',
              isActive: productCategory.isActive ?? true,
            });
          },
          error: (err: unknown) => {
            const message =
              err instanceof Error && err.message
                ? err.message
                : 'Failed to load product category details.';
            this.notification.showError(message);
            this.dialogRef.close(false);
          },
        });
      return;
    }

    forkJoin({
      categories: this.primaryCategoryService.getAll(),
      subcategories: this.subcategoryService.getAll(),
    })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isFetching.set(false)),
      )
      .subscribe({
        next: ({ categories, subcategories }) => {
          this.primaryCategories.set(categories.filter((c) => c.isActive));
          this.allSubcategories.set(subcategories.filter((s) => s.isActive));
        },
        error: (err: unknown) => {
          const message =
            err instanceof Error && err.message
              ? err.message
              : 'Failed to load catalog taxonomy options.';
          this.notification.showError(message);
          this.dialogRef.close(false);
        },
      });
  }

  protected onPrimaryCategoryChange(primaryId: number | string | null): void {
    this.selectedPrimaryCategoryId.set(primaryId);

    const currentSubId = this.form.controls.subcategoryId.value;
    if (currentSubId === null || primaryId === null) {
      return;
    }

    const stillValid = this.filteredSubcategories().some(
      (sub) => String(sub.id) === String(currentSubId),
    );
    if (!stillValid) {
      this.form.controls.subcategoryId.setValue(null);
    }
  }

  protected onSubcategoryChange(subcategoryId: number | string | null): void {
    if (subcategoryId === null || this.selectedPrimaryCategoryId() !== null) {
      return;
    }

    const matched = this.allSubcategories().find((s) => String(s.id) === String(subcategoryId));
    if (matched) {
      this.selectedPrimaryCategoryId.set(matched.primaryCategoryId);
    }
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
    if (raw.subcategoryId === null) {
      this.form.controls.subcategoryId.markAsTouched();
      return;
    }

    const payload: ProductCategoryRequest = {
      subcategoryId: raw.subcategoryId,
      name: raw.name.trim(),
      slug: raw.slug.trim().toLowerCase(),
      description: raw.description.trim(),
      isActive: raw.isActive,
    };

    this.isSaving.set(true);
    const productCategoryId = this.data?.id;
    const request$ =
      productCategoryId !== undefined && productCategoryId !== null
        ? this.productCategoryService.update(productCategoryId, payload)
        : this.productCategoryService.create(payload);

    request$
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({
        next: (res) => {
          const defaultMsg = this.isEditMode()
            ? 'Product category updated successfully.'
            : 'Successfully created';
          this.notification.showSuccess(res.message || defaultMsg);
          this.dialogRef.close(true);
        },
        error: (err: unknown) => {
          const message =
            err instanceof Error && err.message
              ? err.message
              : 'Failed to save product category.';
          this.notification.showError(message);
        },
      });
  }
}
