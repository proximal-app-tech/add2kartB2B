import { DestroyRef, Component, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatChipsModule } from '@angular/material/chips';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTabsModule } from '@angular/material/tabs';
import { catchError, finalize, forkJoin, of } from 'rxjs';
import { NotificationService } from '../../../core/services/notification.service';
import { Product } from '../../products/product.model';
import { ProductService } from '../../products/product.service';
import { Supplier, SupplierRequest } from '../supplier.model';
import { SupplierService } from '../supplier.service';

export interface SupplierDialogData {
  id?: number | string;
  item?: Supplier;
}

@Component({
  selector: 'app-supplier-dialog',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatCheckboxModule,
    MatChipsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    MatSlideToggleModule,
    MatTabsModule,
  ],
  templateUrl: './supplier-dialog.html',
  styleUrl: './supplier-dialog.css',
})
export class SupplierDialogComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly dialogRef = inject(MatDialogRef<SupplierDialogComponent, boolean>);
  private readonly data = inject<SupplierDialogData | null>(MAT_DIALOG_DATA, {
    optional: true,
  });
  private readonly supplierService = inject(SupplierService);
  private readonly productService = inject(ProductService);
  private readonly notification = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly isEditMode = computed(() => {
    const id = this.data?.id;
    return (id !== undefined && id !== null && id !== '') || this.data?.item !== undefined;
  });

  protected readonly isFetching = signal(false);
  protected readonly isSaving = signal(false);
  protected readonly selectedTabIndex = signal(0);
  protected readonly sameAsCorporateAddress = signal(false);
  protected readonly productSearchText = signal('');

  protected readonly products = signal<readonly Product[]>([]);
  private readonly productByIdMap = computed(
    () => new Map(this.products().map((product) => [Number(product.id), product])),
  );

  protected readonly selectedProductIds = signal<readonly number[]>([]);
  protected readonly selectedProducts = computed<readonly Product[]>(() => {
    const byId = this.productByIdMap();
    return this.selectedProductIds()
      .map((id) => byId.get(Number(id)))
      .filter((product): product is Product => product !== undefined);
  });

  protected readonly form = this.fb.group({
    supplierLegalName: ['', [Validators.required, Validators.maxLength(160)]],
    tradingName: ['', [Validators.required, Validators.maxLength(160)]],
    corporateAddress: ['', [Validators.required, Validators.maxLength(400)]],
    corporateCity: ['', [Validators.required, Validators.maxLength(100)]],
    corporateState: ['', [Validators.required, Validators.maxLength(100)]],
    corporateZipCode: ['', [Validators.required, Validators.maxLength(20)]],
    corporateCountry: ['India', [Validators.required, Validators.maxLength(100)]],
    warehouseAddress: ['', [Validators.required, Validators.maxLength(400)]],
    accountManager: ['', [Validators.required, Validators.maxLength(120)]],
    escalationContact: ['', [Validators.required, Validators.maxLength(40)]],
    accountingPayableContact: ['', [Validators.required, Validators.maxLength(40)]],
    isFSSAICertification: [false],
    fssaiCertificationNumber: [{ value: '', disabled: true }, [Validators.maxLength(50)]],
    countryOfOrigin: ['India', [Validators.required, Validators.maxLength(100)]],
    taxIdentificationNumber: ['', [Validators.required, Validators.maxLength(50)]],
    bankAccountName: ['', [Validators.required, Validators.maxLength(160)]],
    bankAccountNumber: ['', [Validators.required, Validators.maxLength(60)]],
    bankName: ['', [Validators.required, Validators.maxLength(120)]],
    ifscCode: ['', [Validators.required, Validators.maxLength(30)]],
    swiftCode: ['', [Validators.maxLength(30)]],
    productIds: this.fb.control<number[]>([]),
  });

  constructor() {
    this.form.controls.corporateAddress.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((address) => {
        if (this.sameAsCorporateAddress()) {
          this.form.controls.warehouseAddress.setValue(address, { emitEvent: false });
        }
      });

    this.form.controls.isFSSAICertification.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((enabled) => {
        this.syncFssaiFieldState(enabled);
      });

    this.form.controls.productIds.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((ids) => {
        this.selectedProductIds.set(ids ?? []);
      });
  }

  ngOnInit(): void {
    const supplierId = this.data?.id;
    const fallbackItem = this.data?.item;
    const hasValidId = supplierId !== undefined && supplierId !== null && supplierId !== '';

    this.isFetching.set(true);

    forkJoin({
      products: this.productService.getAll().pipe(catchError(() => of([]))),
      supplier: hasValidId
        ? this.supplierService.getById(supplierId)
        : fallbackItem
          ? of(fallbackItem)
          : of(null),
    })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isFetching.set(false)),
      )
      .subscribe({
        next: ({ products, supplier }) => {
          this.products.set(products);

          const resolved = this.mergeWithFallback(supplier, fallbackItem);
          if (resolved) {
            this.patchSupplierForm(resolved);
          }
        },
        error: (err: unknown) => {
          const message =
            err instanceof Error && err.message ? err.message : 'Failed to load supplier details.';
          this.notification.showError(message);
          this.dialogRef.close(false);
        },
      });
  }

  protected onSameAddressToggle(checked: boolean): void {
    this.sameAsCorporateAddress.set(checked);
    if (checked) {
      this.form.controls.warehouseAddress.setValue(
        this.form.controls.corporateAddress.value,
      );
    }
  }

  protected onWarehouseAddressInput(): void {
    if (
      this.sameAsCorporateAddress() &&
      this.form.controls.warehouseAddress.value !== this.form.controls.corporateAddress.value
    ) {
      this.sameAsCorporateAddress.set(false);
    }
  }

  protected onProductSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.productSearchText.set(value);
  }

  protected matchesProductFilter(product: Product): boolean {
    const query = this.productSearchText().trim().toLowerCase();
    if (!query) {
      return true;
    }
    return (
      product.productName.toLowerCase().includes(query) ||
      product.sku.toLowerCase().includes(query) ||
      product.brandName.toLowerCase().includes(query)
    );
  }

  protected removeProductId(productId: number | string): void {
    const target = Number(productId);
    const updated = this.form.controls.productIds.value.filter((id) => Number(id) !== target);
    this.form.controls.productIds.setValue(updated);
  }

  protected toNumericId(id: number | string): number {
    return Number(id);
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
    const payload: SupplierRequest = {
      supplierLegalName: raw.supplierLegalName.trim(),
      tradingName: raw.tradingName.trim(),
      corporateAddress: raw.corporateAddress.trim(),
      corporateCity: raw.corporateCity.trim(),
      corporateState: raw.corporateState.trim(),
      corporateZipCode: raw.corporateZipCode.trim(),
      corporateCountry: raw.corporateCountry.trim(),
      warehouseAddress: raw.warehouseAddress.trim(),
      accountManager: raw.accountManager.trim(),
      escalationContact: raw.escalationContact.trim(),
      accountingPayableContact: raw.accountingPayableContact.trim(),
      isFSSAICertification: Boolean(raw.isFSSAICertification),
      fssaiCertificationNumber: raw.isFSSAICertification
        ? raw.fssaiCertificationNumber.trim()
        : '',
      countryOfOrigin: raw.countryOfOrigin.trim(),
      taxIdentificationNumber: raw.taxIdentificationNumber.trim(),
      bankAccountNumber: raw.bankAccountNumber.trim(),
      bankAccountName: raw.bankAccountName.trim(),
      bankName: raw.bankName.trim(),
      ifscCode: raw.ifscCode.trim(),
      swiftCode: raw.swiftCode.trim(),
      productIds: (raw.productIds ?? []).map((id) => Number(id)).filter((id) => id > 0),
    };

    this.isSaving.set(true);
    const supplierId = this.data?.id ?? this.data?.item?.id;
    const hasEditId = supplierId !== undefined && supplierId !== null && supplierId !== '';

    const request$ = hasEditId
      ? this.supplierService.update(supplierId, payload)
      : this.supplierService.create(payload);

    request$
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({
        next: (res) => {
          const defaultMsg = this.isEditMode()
            ? 'Supplier updated successfully.'
            : 'Successfully created';
          this.notification.showSuccess(res.message || defaultMsg);
          this.dialogRef.close(true);
        },
        error: (err: unknown) => {
          const message =
            err instanceof Error && err.message ? err.message : 'Failed to save supplier.';
          this.notification.showError(message);
        },
      });
  }

  private syncFssaiFieldState(isCertified: boolean): void {
    const fssaiCtrl = this.form.controls.fssaiCertificationNumber;
    if (isCertified) {
      fssaiCtrl.enable({ emitEvent: false });
      fssaiCtrl.setValidators([Validators.required, Validators.maxLength(50)]);
    } else {
      fssaiCtrl.clearValidators();
      fssaiCtrl.setValue('', { emitEvent: false });
      fssaiCtrl.disable({ emitEvent: false });
    }
    fssaiCtrl.updateValueAndValidity({ emitEvent: false });
  }

  private mergeWithFallback(
    fetched: Supplier | null,
    fallback: Supplier | undefined,
  ): Supplier | null {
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
      supplierLegalName: fetched.supplierLegalName || fallback.supplierLegalName,
      tradingName: fetched.tradingName || fallback.tradingName,
      productIds:
        fetched.productIds?.length ? fetched.productIds : (fallback.productIds ?? []),
    };
  }

  private patchSupplierForm(supplier: Supplier): void {
    const fssaiEnabled = Boolean(supplier.isFSSAICertification);
    this.syncFssaiFieldState(fssaiEnabled);

    const sameAddress =
      Boolean(supplier.corporateAddress) &&
      supplier.corporateAddress === supplier.warehouseAddress;
    this.sameAsCorporateAddress.set(sameAddress);

    this.form.patchValue({
      supplierLegalName: supplier.supplierLegalName,
      tradingName: supplier.tradingName,
      corporateAddress: supplier.corporateAddress,
      corporateCity: supplier.corporateCity,
      corporateState: supplier.corporateState,
      corporateZipCode: supplier.corporateZipCode,
      corporateCountry: supplier.corporateCountry || 'India',
      warehouseAddress: supplier.warehouseAddress,
      accountManager: supplier.accountManager,
      escalationContact: supplier.escalationContact,
      accountingPayableContact: supplier.accountingPayableContact,
      isFSSAICertification: fssaiEnabled,
      fssaiCertificationNumber: fssaiEnabled ? (supplier.fssaiCertificationNumber ?? '') : '',
      countryOfOrigin: supplier.countryOfOrigin || 'India',
      taxIdentificationNumber: supplier.taxIdentificationNumber,
      bankAccountName: supplier.bankAccountName,
      bankAccountNumber: supplier.bankAccountNumber,
      bankName: supplier.bankName,
      ifscCode: supplier.ifscCode,
      swiftCode: supplier.swiftCode ?? '',
      productIds: supplier.productIds ?? [],
    });

    this.selectedProductIds.set(supplier.productIds ?? []);
  }

  private focusFirstInvalidTab(): void {
    const tab0Controls = [
      this.form.controls.supplierLegalName,
      this.form.controls.tradingName,
      this.form.controls.corporateAddress,
      this.form.controls.corporateCity,
      this.form.controls.corporateState,
      this.form.controls.corporateZipCode,
      this.form.controls.corporateCountry,
      this.form.controls.warehouseAddress,
    ];
    if (tab0Controls.some((ctrl) => ctrl.invalid)) {
      this.selectedTabIndex.set(0);
      return;
    }

    const tab1Controls = [
      this.form.controls.accountManager,
      this.form.controls.escalationContact,
      this.form.controls.accountingPayableContact,
      this.form.controls.countryOfOrigin,
      this.form.controls.taxIdentificationNumber,
      this.form.controls.fssaiCertificationNumber,
    ];
    if (tab1Controls.some((ctrl) => ctrl.invalid)) {
      this.selectedTabIndex.set(1);
      return;
    }

    const tab2Controls = [
      this.form.controls.bankAccountName,
      this.form.controls.bankAccountNumber,
      this.form.controls.bankName,
      this.form.controls.ifscCode,
      this.form.controls.swiftCode,
    ];
    if (tab2Controls.some((ctrl) => ctrl.invalid)) {
      this.selectedTabIndex.set(2);
    }
  }
}
