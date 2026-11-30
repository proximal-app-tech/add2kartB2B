import { DecimalPipe } from '@angular/common';
import { COMMA, ENTER } from '@angular/cdk/keycodes';
import { DestroyRef, Component, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatChipInputEvent, MatChipsModule } from '@angular/material/chips';
import { MatNativeDateModule } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { catchError, finalize, forkJoin, of } from 'rxjs';
import { NotificationService } from '../../../core/services/notification.service';
import { Product } from '../../products/product.model';
import { ProductService } from '../../products/product.service';
import { Discount, DiscountRequest, DiscountType } from '../discount.model';
import { DiscountService } from '../discount.service';

export interface DiscountDialogData {
  id?: number | string;
  item?: Discount;
}

const dateRangeValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const start = control.get('startDate')?.value as Date | null;
  const end = control.get('endDate')?.value as Date | null;

  if (!(start instanceof Date) || !(end instanceof Date)) {
    return null;
  }

  const startDay = new Date(start.getFullYear(), start.getMonth(), start.getDate()).getTime();
  const endDay = new Date(end.getFullYear(), end.getMonth(), end.getDate()).getTime();

  return endDay < startDay ? { dateRangeInvalid: true } : null;
};

@Component({
  selector: 'app-discount-dialog',
  imports: [
    DecimalPipe,
    ReactiveFormsModule,
    MatButtonModule,
    MatChipsModule,
    MatDatepickerModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatNativeDateModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    MatSlideToggleModule,
  ],
  templateUrl: './discount-dialog.html',
  styleUrl: './discount-dialog.css',
})
export class DiscountDialogComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly dialogRef = inject(MatDialogRef<DiscountDialogComponent, boolean>);
  private readonly data = inject<DiscountDialogData | null>(MAT_DIALOG_DATA, {
    optional: true,
  });
  private readonly discountService = inject(DiscountService);
  private readonly productService = inject(ProductService);
  private readonly notification = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly DiscountType = DiscountType;
  protected readonly separatorKeysCodes = [ENTER, COMMA] as const;

  protected readonly discountTypeOptions = [
    { value: DiscountType.Percentage, label: 'Percentage (%)' },
    { value: DiscountType.Flat, label: 'Flat Amount (₹)' },
  ] as const;

  protected readonly isEditMode = computed(() => {
    const id = this.data?.id;
    return (id !== undefined && id !== null && id !== '') || this.data?.item !== undefined;
  });

  protected readonly isFetching = signal(false);
  protected readonly isSaving = signal(false);
  protected readonly productIds = signal<number[]>([]);
  protected readonly allProducts = signal<readonly Product[]>([]);
  private readonly productByIdMap = computed(
    () => new Map(this.allProducts().map((product) => [String(product.id), product])),
  );
  protected readonly assignedProducts = computed<readonly Product[]>(() => {
    const discountId = this.data?.id ?? this.data?.item?.id;
    const hasId = discountId !== undefined && discountId !== null && discountId !== '';
    const seen = new Set<string>();
    const list: Product[] = [];

    if (hasId) {
      for (const product of this.allProducts()) {
        if (
          product.autoDiscountId !== null &&
          product.autoDiscountId !== undefined &&
          String(product.autoDiscountId) === String(discountId)
        ) {
          const key = String(product.id);
          if (!seen.has(key)) {
            seen.add(key);
            list.push(product);
          }
        }
      }
    }

    for (const id of this.productIds()) {
      const key = String(id);
      if (seen.has(key)) {
        continue;
      }
      const matched = this.productByIdMap().get(key);
      if (matched) {
        seen.add(key);
        list.push(matched);
      }
    }

    return list;
  });
  protected readonly productInputError = signal<string>('');
  protected readonly selectedDiscountType = signal<DiscountType>(DiscountType.Percentage);
  protected readonly isPercentageType = computed(
    () => this.selectedDiscountType() === DiscountType.Percentage,
  );

  protected readonly form = this.fb.group(
    {
      discountName: ['', [Validators.required, Validators.maxLength(120)]],
      discountType: [DiscountType.Percentage, [Validators.required]],
      discountValue: this.fb.control<number | null>(null, [
        Validators.required,
        Validators.min(0.01),
        Validators.max(100),
      ]),
      startDate: this.fb.control<Date | null>(null, [Validators.required]),
      endDate: this.fb.control<Date | null>(null, [Validators.required]),
      isActive: [true],
    },
    { validators: [dateRangeValidator] },
  );

  constructor() {
    this.form.controls.discountType.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((type) => {
        this.selectedDiscountType.set(type);
        this.applyDiscountValueValidators(type);
      });
  }

  ngOnInit(): void {
    const discountId = this.data?.id;
    const fallbackItem = this.data?.item;
    const hasValidId = discountId !== undefined && discountId !== null && discountId !== '';

    this.isFetching.set(true);
    forkJoin({
      products: this.productService.getAll().pipe(catchError(() => of([]))),
      discount: hasValidId
        ? this.discountService.getById(discountId)
        : fallbackItem
          ? of(fallbackItem)
          : of(null),
    })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isFetching.set(false)),
      )
      .subscribe({
        next: ({ products, discount }) => {
          this.allProducts.set(products);
          if (!discount) {
            return;
          }

          const discountType =
            discount.discountType ?? fallbackItem?.discountType ?? DiscountType.Percentage;
          this.selectedDiscountType.set(discountType);
          this.applyDiscountValueValidators(discountType);

          this.form.patchValue({
            discountName: discount.discountName || fallbackItem?.discountName || '',
            discountType,
            discountValue: discount.discountValue ?? fallbackItem?.discountValue ?? null,
            startDate: this.parseIsoDate(discount.startDate || fallbackItem?.startDate),
            endDate: this.parseIsoDate(discount.endDate || fallbackItem?.endDate),
            isActive: discount.isActive ?? fallbackItem?.isActive ?? true,
          });

          const linkedIds =
            discount.autoDiscountProducts?.length
              ? discount.autoDiscountProducts
              : (fallbackItem?.autoDiscountProducts ?? []);
          this.productIds.set([...linkedIds]);
        },
        error: (err: unknown) => {
          const message =
            err instanceof Error && err.message ? err.message : 'Failed to load discount details.';
          this.notification.showError(message);
          this.dialogRef.close(false);
        },
      });
  }

  protected formatChipLabel(productId: number): string {
    const product = this.productByIdMap().get(String(productId));
    return product ? `${product.productName} (#${productId})` : `#${productId}`;
  }

  protected addProductId(event: MatChipInputEvent): void {
    const rawValue = (event.value ?? '').trim();
    if (!rawValue) {
      this.productInputError.set('');
      return;
    }

    const tokens = rawValue
      .split(',')
      .map((part) => part.trim())
      .filter((part) => part.length > 0);

    const parsedIds: number[] = [];
    for (const token of tokens) {
      if (!/^\d+$/.test(token) || Number(token) <= 0) {
        this.productInputError.set('Enter positive whole numeric Product IDs only.');
        return;
      }
      parsedIds.push(Number(token));
    }

    this.productInputError.set('');
    this.productIds.update((existing) => {
      const merged = new Set(existing);
      for (const id of parsedIds) {
        merged.add(id);
      }
      return Array.from(merged);
    });

    event.chipInput.clear();
  }

  protected removeProductId(productId: number): void {
    this.productIds.update((existing) => existing.filter((id) => id !== productId));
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
    if (raw.discountValue === null || !raw.startDate || !raw.endDate) {
      this.form.markAllAsTouched();
      return;
    }

    const payload: DiscountRequest = {
      discountName: raw.discountName.trim(),
      discountType: raw.discountType,
      discountValue: Number(raw.discountValue),
      startDate: raw.startDate.toISOString(),
      endDate: raw.endDate.toISOString(),
      autoDiscountProducts: [...this.productIds()],
      isActive: Boolean(raw.isActive),
    };

    this.isSaving.set(true);
    const discountId = this.data?.id ?? this.data?.item?.id;
    const hasEditId = discountId !== undefined && discountId !== null && discountId !== '';
    const request$ = hasEditId
      ? this.discountService.update(discountId, payload)
      : this.discountService.create(payload);

    request$
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({
        next: (res) => {
          const defaultMsg = this.isEditMode()
            ? 'Discount updated successfully.'
            : 'Successfully created';
          this.notification.showSuccess(res.message || defaultMsg);
          this.dialogRef.close(true);
        },
        error: (err: unknown) => {
          const message =
            err instanceof Error && err.message ? err.message : 'Failed to save discount.';
          this.notification.showError(message);
        },
      });
  }

  private applyDiscountValueValidators(type: DiscountType): void {
    const validators =
      type === DiscountType.Percentage
        ? [Validators.required, Validators.min(0.01), Validators.max(100)]
        : [Validators.required, Validators.min(0.01)];

    this.form.controls.discountValue.setValidators(validators);
    this.form.controls.discountValue.updateValueAndValidity({ emitEvent: false });
  }

  private parseIsoDate(value: string | undefined): Date | null {
    if (!value) {
      return null;
    }
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
}
