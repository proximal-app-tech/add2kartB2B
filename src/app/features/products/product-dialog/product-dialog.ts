import { DestroyRef, Component, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  FormArray,
  FormControl,
  FormGroup,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { catchError, finalize, forkJoin, of } from 'rxjs';
import { NotificationService } from '../../../core/services/notification.service';
import { StringListEditorComponent } from '../../../shared/components/string-list-editor/string-list-editor';
import { Discount, DiscountType } from '../../discounts/discount.model';
import { DiscountService } from '../../discounts/discount.service';
import { ProductCategory } from '../../product-categories/product-category.model';
import { ProductCategoryService } from '../../product-categories/product-category.service';
import { Supplier } from '../../suppliers/supplier.model';
import { SupplierService } from '../../suppliers/supplier.service';
import { TaxGroup } from '../../tax-groups/tax-group.model';
import { TaxGroupService } from '../../tax-groups/tax-group.service';
import {
  Product,
  ProductCreateRequest,
  ProductUpdateRequest,
  ProductVariant,
} from '../product.model';
import { ProductService } from '../product.service';

export interface ProductDialogData {
  id?: number | string;
  item?: Product;
}

type VariantFormGroup = FormGroup<{
  variant: FormControl<string>;
  price: FormControl<number | null>;
  stockValue: FormControl<number | null>;
  Weight_in_kg: FormControl<number | null>;
}>;

@Component({
  selector: 'app-product-dialog',
  imports: [
    ReactiveFormsModule,
    StringListEditorComponent,
    MatAutocompleteModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    MatSlideToggleModule,
    MatTabsModule,
    MatTooltipModule,
  ],
  templateUrl: './product-dialog.html',
  styleUrl: './product-dialog.css',
})
export class ProductDialogComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly dialogRef = inject(MatDialogRef<ProductDialogComponent, boolean>);
  private readonly data = inject<ProductDialogData | null>(MAT_DIALOG_DATA, {
    optional: true,
  });
  private readonly supplierService = inject(SupplierService);
  private readonly productCategoryService = inject(ProductCategoryService);
  private readonly discountService = inject(DiscountService);
  private readonly taxGroupService = inject(TaxGroupService);
  private readonly productService = inject(ProductService);
  private readonly notification = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly unitSuggestions = ['Nos', 'g', 'kg', 'ml', 'L', 'pcs', 'pack', 'box'] as const;

  protected readonly isEditMode = computed(() => {
    const id = this.data?.id;
    return (id !== undefined && id !== null && id !== '') || this.data?.item !== undefined;
  });

  protected readonly isFetching = signal(false);
  protected readonly isSaving = signal(false);
  protected readonly selectedTabIndex = signal(0);

  protected readonly suppliers = signal<readonly Supplier[]>([]);
  protected readonly productCategories = signal<readonly ProductCategory[]>([]);
  protected readonly discounts = signal<readonly Discount[]>([]);
  protected readonly taxGroups = signal<readonly TaxGroup[]>([]);

  private loadedProduct: Product | null = null;

  protected readonly compareIds = (a: unknown, b: unknown): boolean =>
    a !== undefined && a !== null && b !== undefined && b !== null && String(a) === String(b);

  protected readonly form = this.fb.group({
    productName: ['', [Validators.required, Validators.maxLength(200)]],
    sku: ['', [Validators.required, Validators.maxLength(100)]],
    globalIdentifier: ['', [Validators.maxLength(64)]],
    brandName: ['', [Validators.required, Validators.maxLength(120)]],
    supplierID: this.fb.control<number | string | null>(null, [Validators.required]),
    productCategoryId: this.fb.control<number | string | null>(null, [Validators.required]),
    shortDescription: ['', [Validators.maxLength(500)]],
    longDescription: ['', [Validators.maxLength(4000)]],
    isActive: [true],
    price: this.fb.control<number | null>(null, [Validators.required, Validators.min(0)]),
    stockValue: this.fb.control<number | null>(null, [
      Validators.min(0),
      Validators.pattern(/^\d+$/),
    ]),
    Weight_in_kg: this.fb.control<number | null>(null, [Validators.required, Validators.min(0)]),
    variantValue: this.fb.control<number | null>(0, [Validators.min(0)]),
    unitOfMeasure: ['Nos', [Validators.maxLength(32)]],
    isMultipleVariant: [false],
    variantList: this.fb.array<VariantFormGroup>([], [Validators.required]),
    taxGroupId: this.fb.control<number | string | null>(null),
    autoDiscountId: this.fb.control<number | string | null>(null),
    keyFeatures: this.fb.array<FormControl<string>>([]),
    images: this.fb.array<FormControl<string>>([]),
    productVideos: this.fb.array<FormControl<string>>([]),
    isReturnEligible: [false],
    returnConditions: this.fb.array<FormControl<string>>([]),
    isExchangeEligible: [false],
    exchangeConditions: this.fb.array<FormControl<string>>([]),
  });

  constructor() {
    this.syncVariantMode(false);
    this.form.controls.isMultipleVariant.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((isMultiple) => {
        this.syncVariantMode(isMultiple);
      });
  }

  ngOnInit(): void {
    const productId = this.data?.id;
    const fallbackItem = this.data?.item;
    const hasValidId = productId !== undefined && productId !== null && productId !== '';

    this.isFetching.set(true);

    forkJoin({
      suppliers: this.supplierService.getAll().pipe(
        catchError((err: unknown) => {
          const msg =
            err instanceof Error && err.message ? err.message : 'Failed to load suppliers.';
          this.notification.showError(msg);
          return of([]);
        }),
      ),
      categories: this.productCategoryService.getAll().pipe(catchError(() => of([]))),
      discounts: this.discountService.getAll().pipe(catchError(() => of([]))),
      taxGroups: this.taxGroupService.getAll().pipe(catchError(() => of([]))),
      product: hasValidId
        ? this.productService.getById(productId)
        : fallbackItem
          ? of(fallbackItem)
          : of(null),
    })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isFetching.set(false)),
      )
      .subscribe({
        next: ({ suppliers, categories, discounts, taxGroups, product }) => {
          const resolved = this.mergeWithFallback(product, fallbackItem);
          this.loadedProduct = resolved;

          this.suppliers.set(suppliers);
          this.productCategories.set(
            categories.filter(
              (c) =>
                c.isActive || (resolved && String(c.id) === String(resolved.productCategoryId)),
            ),
          );
          this.discounts.set(
            discounts.filter(
              (d) =>
                d.isActive ||
                (resolved?.autoDiscountId !== null &&
                  resolved?.autoDiscountId !== undefined &&
                  String(d.id) === String(resolved.autoDiscountId)),
            ),
          );
          this.taxGroups.set(
            taxGroups.filter(
              (tg) =>
                tg.isActive ||
                (resolved?.taxGroupId !== null &&
                  resolved?.taxGroupId !== undefined &&
                  String(tg.id) === String(resolved.taxGroupId)),
            ),
          );

          if (resolved) {
            this.patchProductForm(resolved);
          }
        },
        error: (err: unknown) => {
          const message =
            err instanceof Error && err.message ? err.message : 'Failed to load product details.';
          this.notification.showError(message);
          this.dialogRef.close(false);
        },
      });
  }

  protected formatDiscountLabel(discount: Discount): string {
    const valueLabel =
      discount.discountType === DiscountType.Flat
        ? `₹${discount.discountValue}`
        : `${discount.discountValue}%`;
    return `${discount.discountName} (${valueLabel})`;
  }

  protected formatTaxGroupLabel(group: TaxGroup): string {
    if (group.taxCode && group.taxName) {
      return `${group.taxName} (${group.taxCode})`;
    }
    return group.taxName || group.taxCode || `Tax Group #${group.id}`;
  }

  protected onMultipleVariantChange(checked: boolean): void {
    if (checked && this.form.controls.variantList.length === 0) {
      this.addVariant();
    }
  }

  protected addVariant(initial?: Partial<ProductVariant>): void {
    this.form.controls.variantList.push(this.createVariantGroup(initial));
  }

  protected removeVariant(index: number): void {
    this.form.controls.variantList.removeAt(index);
  }

  protected onCancel(): void {
    this.dialogRef.close(false);
  }

  protected onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.focusFirstInvalidTab();
      this.notification.showError('Please complete all required fields before saving.');
      return;
    }

    if (this.isSaving() || this.isFetching()) {
      return;
    }

    const raw = this.form.getRawValue();
    const isMultipleVariant = Boolean(raw.isMultipleVariant);

    if (
      raw.supplierID === null ||
      raw.productCategoryId === null ||
      (!isMultipleVariant && (raw.price === null || raw.Weight_in_kg === null))
    ) {
      this.form.markAllAsTouched();
      this.focusFirstInvalidTab();
      return;
    }

    const variantList: ProductVariant[] = isMultipleVariant
      ? this.form.controls.variantList.controls.map((group) => {
        const val = group.getRawValue();
        const weight = Number(val.Weight_in_kg ?? 0);
        return {
          variant: val.variant.trim(),
          price: Number(val.price ?? 0),
          stockValue: Math.trunc(Number(val.stockValue ?? 0)),
          Weight_in_kg: Number.isFinite(weight) ? weight : 0,
        };
      })
      : [];

    const rawStockValue: unknown = raw.stockValue;
    const stockValue =
      !isMultipleVariant &&
        rawStockValue !== null &&
        rawStockValue !== undefined &&
        rawStockValue !== ''
        ? Math.trunc(Number(rawStockValue))
        : null;

    const basePayload: ProductCreateRequest = {
      supplierID: raw.supplierID,
      productName: raw.productName.trim(),
      sku: raw.sku.trim(),
      globalIdentifier: raw.globalIdentifier.trim(),
      brandName: raw.brandName.trim(),
      productCategoryId: raw.productCategoryId,
      shortDescription: raw.shortDescription.trim(),
      longDescription: raw.longDescription.trim(),
      keyFeatures: this.extractStrings(this.form.controls.keyFeatures),
      images: this.extractStrings(this.form.controls.images),
      productVideos: this.extractStrings(this.form.controls.productVideos),
      variantValue: isMultipleVariant ? 0 : Number(raw.variantValue ?? 0),
      unitOfMeasure: raw.unitOfMeasure.trim() || 'Nos',
      price: isMultipleVariant ? null : Number(raw.price),
      stockValue,
      Weight_in_kg: isMultipleVariant ? 0 : Number(raw.Weight_in_kg),
      isMultipleVariant,
      variantList,
      taxGroupId: raw.taxGroupId ?? null,
      autoDiscountId: raw.autoDiscountId ?? null,
      isReturnEligible: Boolean(raw.isReturnEligible),
      returnConditions: raw.isReturnEligible
        ? this.extractStrings(this.form.controls.returnConditions)
        : [],
      isExchangeEligible: Boolean(raw.isExchangeEligible),
      exchangeConditions: raw.isExchangeEligible
        ? this.extractStrings(this.form.controls.exchangeConditions)
        : [],
    };

    this.isSaving.set(true);
    const productId = this.data?.id ?? this.data?.item?.id;
    const hasEditId = productId !== undefined && productId !== null && productId !== '';

    const request$ = hasEditId
      ? this.productService.update(productId, this.buildUpdatePayload(basePayload, raw.isActive))
      : this.productService.create(basePayload);

    request$
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({
        next: (res) => {
          const defaultMsg = this.isEditMode()
            ? 'Product updated successfully.'
            : 'Successfully created';
          this.notification.showSuccess(res.message || defaultMsg);
          this.dialogRef.close(true);
        },
        error: (err: unknown) => {
          const message =
            err instanceof Error && err.message ? err.message : 'Failed to save product.';
          this.notification.showError(message);
        },
      });
  }

  private buildUpdatePayload(
    base: ProductCreateRequest,
    isActive: boolean,
  ): ProductUpdateRequest {
    const payload: ProductUpdateRequest = {
      ...base,
      isActive: Boolean(isActive),
    };

    if (this.loadedProduct?.isDeleted !== undefined) {
      payload.isDeleted = this.loadedProduct.isDeleted;
    }
    if (this.loadedProduct?.createdAt !== undefined) {
      payload.createdAt = this.loadedProduct.createdAt;
    }
    if (this.loadedProduct?.updatedAt !== undefined) {
      payload.updatedAt = this.loadedProduct.updatedAt;
    }

    return payload;
  }

  private mergeWithFallback(
    fetched: Product | null,
    fallback: Product | undefined,
  ): Product | null {
    if (!fetched && !fallback) {
      return null;
    }
    if (!fetched) {
      return fallback ?? null;
    }
    if (!fallback) {
      return fetched;
    }

    return {
      ...fallback,
      ...fetched,
      id: fetched.id !== '' ? fetched.id : fallback.id,
      supplierID: fetched.supplierID !== '' ? fetched.supplierID : fallback.supplierID,
      productCategoryId:
        fetched.productCategoryId !== '' ? fetched.productCategoryId : fallback.productCategoryId,
      productName: fetched.productName || fallback.productName,
      sku: fetched.sku || fallback.sku,
      brandName: fetched.brandName || fallback.brandName,
    };
  }

  private patchProductForm(product: Product): void {
    const isMultipleVariant = Boolean(product.isMultipleVariant);

    this.replaceVariantFormArray(product.variantList ?? []);

    this.form.patchValue(
      {
        productName: product.productName,
        sku: product.sku,
        globalIdentifier: product.globalIdentifier ?? '',
        brandName: product.brandName,
        supplierID: product.supplierID !== '' ? product.supplierID : null,
        productCategoryId: product.productCategoryId !== '' ? product.productCategoryId : null,
        shortDescription: product.shortDescription ?? '',
        longDescription: product.longDescription ?? '',
        isActive: product.isActive ?? true,
        price: product.price ?? (isMultipleVariant ? null : 0),
        stockValue: product.stockValue ?? null,
        Weight_in_kg: product.Weight_in_kg ?? null,
        variantValue: product.variantValue ?? 0,
        unitOfMeasure: product.unitOfMeasure || 'Nos',
        isMultipleVariant,
        taxGroupId: product.taxGroupId ?? null,
        autoDiscountId: product.autoDiscountId ?? null,
        isReturnEligible: Boolean(product.isReturnEligible),
        isExchangeEligible: Boolean(product.isExchangeEligible),
      },
      { emitEvent: false },
    );

    this.syncVariantMode(isMultipleVariant);

    this.replaceFormArray(this.form.controls.keyFeatures, product.keyFeatures);
    this.replaceFormArray(this.form.controls.images, product.images);
    this.replaceFormArray(this.form.controls.productVideos, product.productVideos);
    this.replaceFormArray(this.form.controls.returnConditions, product.returnConditions);
    this.replaceFormArray(this.form.controls.exchangeConditions, product.exchangeConditions);
  }

  private createVariantGroup(initial?: Partial<ProductVariant>): VariantFormGroup {
    return this.fb.group({
      variant: [initial?.variant ?? '', [Validators.required, Validators.maxLength(100)]],
      price: this.fb.control<number | null>(initial?.price ?? null, [
        Validators.required,
        Validators.min(0),
      ]),
      stockValue: this.fb.control<number | null>(initial?.stockValue ?? null, [
        Validators.required,
        Validators.min(0),
        Validators.pattern(/^\d+$/),
      ]),
      Weight_in_kg: this.fb.control<number | null>(initial?.Weight_in_kg ?? null, [
        Validators.required,
        Validators.min(0),
      ]),
    });
  }

  private replaceVariantFormArray(variants: readonly ProductVariant[]): void {
    this.form.controls.variantList.clear();
    for (const variant of variants) {
      this.form.controls.variantList.push(this.createVariantGroup(variant));
    }
  }

  private syncVariantMode(isMultiple: boolean): void {
    if (isMultiple) {
      this.form.controls.price.disable({ emitEvent: false });
      this.form.controls.stockValue.disable({ emitEvent: false });
      this.form.controls.Weight_in_kg.disable({ emitEvent: false });
      this.form.controls.variantValue.disable({ emitEvent: false });
      this.form.controls.variantList.enable({ emitEvent: false });
    } else {
      this.form.controls.price.enable({ emitEvent: false });
      this.form.controls.stockValue.enable({ emitEvent: false });
      this.form.controls.Weight_in_kg.enable({ emitEvent: false });
      this.form.controls.variantValue.enable({ emitEvent: false });
      this.form.controls.variantList.disable({ emitEvent: false });
    }
    this.form.controls.variantList.updateValueAndValidity({ emitEvent: false });
  }

  private replaceFormArray(target: FormArray<FormControl<string>>, values: readonly string[]): void {
    target.clear();
    for (const item of values) {
      target.push(new FormControl(item, { nonNullable: true }));
    }
  }

  private extractStrings(array: FormArray<FormControl<string>>): string[] {
    return array.controls
      .map((ctrl) => ctrl.value.trim())
      .filter((value) => value.length > 0);
  }

  private focusFirstInvalidTab(): void {
    const tab0Controls = [
      this.form.controls.productName,
      this.form.controls.sku,
      this.form.controls.brandName,
      this.form.controls.supplierID,
      this.form.controls.productCategoryId,
    ];
    if (tab0Controls.some((ctrl) => ctrl.invalid)) {
      this.selectedTabIndex.set(0);
      return;
    }

    const tab1Controls = [
      this.form.controls.price,
      this.form.controls.stockValue,
      this.form.controls.Weight_in_kg,
      this.form.controls.variantValue,
      this.form.controls.unitOfMeasure,
      this.form.controls.variantList,
    ];
    if (tab1Controls.some((ctrl) => ctrl.invalid)) {
      this.selectedTabIndex.set(1);
    }
  }
}
