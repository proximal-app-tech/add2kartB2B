import { DecimalPipe } from '@angular/common';
import {
  DestroyRef,
  Component,
  OnInit,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { catchError, finalize, forkJoin, of } from 'rxjs';
import { NotificationService } from '../../core/services/notification.service';
import {
  ConfirmDialogComponent,
  ConfirmDialogData,
} from '../../shared/components/confirm-dialog/confirm-dialog';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header';
import { Discount } from '../discounts/discount.model';
import { DiscountService } from '../discounts/discount.service';
import { ProductCategory } from '../product-categories/product-category.model';
import { ProductCategoryService } from '../product-categories/product-category.service';
import { Supplier } from '../suppliers/supplier.model';
import { SupplierService } from '../suppliers/supplier.service';
import { TaxGroup } from '../tax-groups/tax-group.model';
import { TaxGroupService } from '../tax-groups/tax-group.service';
import {
  ProductDialogComponent,
  ProductDialogData,
} from './product-dialog/product-dialog';
import { Product } from './product.model';
import { ProductService } from './product.service';

interface ProductFilterState {
  text: string;
  categoryId: string;
  supplierId: string;
}

@Component({
  selector: 'app-product',
  imports: [
    DecimalPipe,
    PageHeaderComponent,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatPaginatorModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    MatSortModule,
    MatTableModule,
    MatTooltipModule,
  ],
  templateUrl: './product.html',
  styleUrl: './product.css',
})
export class ProductComponent implements OnInit {
  private readonly productService = inject(ProductService);
  private readonly supplierService = inject(SupplierService);
  private readonly categoryService = inject(ProductCategoryService);
  private readonly discountService = inject(DiscountService);
  private readonly taxGroupService = inject(TaxGroupService);
  private readonly dialog = inject(MatDialog);
  private readonly notification = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  private readonly paginator = viewChild(MatPaginator);
  private readonly sort = viewChild(MatSort);

  protected readonly displayedColumns: readonly string[] = [
    'product',
    'sku',
    'category',
    'supplier',
    'priceVariant',
    'taxGroup',
    'autoDiscount',
    'isActive',
    'actions',
  ];

  protected readonly dataSource = new MatTableDataSource<Product>([]);
  protected readonly suppliers = signal<readonly Supplier[]>([]);
  protected readonly categories = signal<readonly ProductCategory[]>([]);
  protected readonly discounts = signal<readonly Discount[]>([]);
  protected readonly taxGroups = signal<readonly TaxGroup[]>([]);

  private readonly supplierMap = computed(
    () => new Map(this.suppliers().map((s) => [String(s.id), s])),
  );
  private readonly categoryMap = computed(
    () => new Map(this.categories().map((c) => [String(c.id), c])),
  );
  private readonly discountMap = computed(
    () => new Map(this.discounts().map((d) => [String(d.id), d])),
  );
  private readonly taxGroupMap = computed(
    () => new Map(this.taxGroups().map((tg) => [String(tg.id), tg])),
  );

  protected readonly isLoading = signal(false);
  protected readonly hasLoadedOnce = signal(false);
  protected readonly filterText = signal('');
  protected readonly selectedCategoryId = signal<string>('ALL');
  protected readonly selectedSupplierId = signal<string>('ALL');
  protected readonly brokenThumbnails = signal<ReadonlySet<string>>(new Set());

  constructor() {
    this.dataSource.sortingDataAccessor = (item, property) => {
      switch (property) {
        case 'product':
          return item.productName.toLowerCase();
        case 'category':
          return this.resolveCategoryName(item).toLowerCase();
        case 'supplier':
          return this.resolveSupplierName(item).toLowerCase();
        case 'priceVariant':
          return this.resolveSortPrice(item);
        case 'taxGroup':
          return (this.resolveTaxGroupName(item) ?? '').toLowerCase();
        case 'autoDiscount':
          return (this.resolveAutoDiscountName(item) ?? '').toLowerCase();
        case 'isActive':
          return item.isActive ? 1 : 0;
        default: {
          const value = item[property as keyof Product];
          return typeof value === 'string' ? value.toLowerCase() : Number(value ?? 0);
        }
      }
    };

    this.dataSource.filterPredicate = (item, serializedFilter) => {
      const parsed = JSON.parse(serializedFilter) as ProductFilterState;

      if (
        parsed.categoryId !== 'ALL' &&
        String(item.productCategoryId) !== parsed.categoryId
      ) {
        return false;
      }

      if (
        parsed.supplierId !== 'ALL' &&
        String(item.supplierID) !== parsed.supplierId
      ) {
        return false;
      }

      if (!parsed.text) {
        return true;
      }

      return (
        item.productName.toLowerCase().includes(parsed.text) ||
        item.sku.toLowerCase().includes(parsed.text) ||
        item.brandName.toLowerCase().includes(parsed.text)
      );
    };

    effect(() => {
      const paginatorInstance = this.paginator();
      if (paginatorInstance && this.dataSource.paginator !== paginatorInstance) {
        this.dataSource.paginator = paginatorInstance;
      }

      const sortInstance = this.sort();
      if (sortInstance && this.dataSource.sort !== sortInstance) {
        this.dataSource.sort = sortInstance;
      }
    });

    effect(() => {
      const filterState: ProductFilterState = {
        text: this.filterText().trim().toLowerCase(),
        categoryId: this.selectedCategoryId(),
        supplierId: this.selectedSupplierId(),
      };
      this.dataSource.filter = JSON.stringify(filterState);
      this.dataSource.paginator?.firstPage();
    });
  }

  ngOnInit(): void {
    this.loadData();
  }

  protected loadData(): void {
    this.isLoading.set(true);

    forkJoin({
      suppliers: this.supplierService.getAll().pipe(catchError(() => of([]))),
      categories: this.categoryService.getAll().pipe(catchError(() => of([]))),
      discounts: this.discountService.getAll().pipe(catchError(() => of([]))),
      taxGroups: this.taxGroupService.getAll().pipe(catchError(() => of([]))),
      products: this.productService.getAll(),
    })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.isLoading.set(false);
          this.hasLoadedOnce.set(true);
        }),
      )
      .subscribe({
        next: ({ suppliers, categories, discounts, taxGroups, products }) => {
          this.suppliers.set(suppliers);
          this.categories.set(categories);
          this.discounts.set(discounts);
          this.taxGroups.set(taxGroups);
          this.brokenThumbnails.set(new Set());
          this.dataSource.data = products;
        },
        error: (err: unknown) => {
          const message =
            err instanceof Error && err.message ? err.message : 'Failed to load products.';
          this.notification.showError(message);
        },
      });
  }

  protected resolveCategoryName(row: Product): string {
    if (row.productCategoryName?.trim()) {
      return row.productCategoryName.trim();
    }
    if (row.productCategory?.name?.trim()) {
      return row.productCategory.name.trim();
    }
    return this.categoryMap().get(String(row.productCategoryId))?.name || '—';
  }

  protected resolveSupplierName(row: Product): string {
    if (row.supplierName?.trim()) {
      return row.supplierName.trim();
    }
    const nestedName =
      row.supplier?.companyName ?? row.supplier?.supplierName ?? row.supplier?.name;
    if (nestedName?.trim()) {
      return nestedName.trim();
    }
    const matched = this.supplierMap().get(String(row.supplierID));
    return (
      matched?.tradingName ||
      matched?.supplierLegalName ||
      (row.supplierID ? `Supplier #${row.supplierID}` : '—')
    );
  }

  protected resolveTaxGroupName(row: Product): string | null {
    if (row.taxGroupName?.trim()) {
      return row.taxGroupName.trim();
    }
    const nested = row.taxGroup?.taxName?.trim() || row.taxGroup?.taxCode?.trim();
    if (nested) {
      return nested;
    }
    if (row.taxGroupId === null || row.taxGroupId === undefined || row.taxGroupId === '') {
      return null;
    }
    const matched = this.taxGroupMap().get(String(row.taxGroupId));
    if (matched) {
      return matched.taxCode && matched.taxName
        ? `${matched.taxName} (${matched.taxCode})`
        : matched.taxName || matched.taxCode;
    }
    return `Tax Group #${row.taxGroupId}`;
  }

  protected resolveAutoDiscountName(row: Product): string | null {
    if (row.autoDiscountName?.trim()) {
      return row.autoDiscountName.trim();
    }
    if (row.autoDiscount?.discountName?.trim()) {
      return row.autoDiscount.discountName.trim();
    }
    if (row.autoDiscountId === null || row.autoDiscountId === undefined || row.autoDiscountId === '') {
      return null;
    }
    return (
      this.discountMap().get(String(row.autoDiscountId))?.discountName ??
      `Discount #${row.autoDiscountId}`
    );
  }

  protected resolveSortPrice(row: Product): number {
    const range = this.formatPriceRange(row);
    return range ? range.min : 0;
  }

  protected formatPriceRange(row: Product): { min: number; max: number } | null {
    if (row.isMultipleVariant && row.variantList?.length) {
      const prices = row.variantList.map((v) => v.price);
      return {
        min: Math.min(...prices),
        max: Math.max(...prices),
      };
    }

    if (row.price !== null && row.price !== undefined) {
      return { min: row.price, max: row.price };
    }

    return null;
  }

  protected formatVariant(row: Product): string {
    if (row.isMultipleVariant && row.variantList?.length) {
      const count = row.variantList.length;
      const labels = row.variantList.map((v) => v.variant).filter((v) => v.length > 0);
      const preview = labels.slice(0, 2).join(', ');
      const suffix = labels.length > 2 ? ', …' : '';
      return preview
        ? `${count} ${count === 1 ? 'variant' : 'variants'} (${preview}${suffix})`
        : `${count} ${count === 1 ? 'variant' : 'variants'}`;
    }

    const parts: string[] = [];
    if (row.variantValue || row.unitOfMeasure) {
      const unitPart = `${row.variantValue ?? ''} ${row.unitOfMeasure ?? ''}`.trim();
      if (unitPart) {
        parts.push(unitPart);
      }
    }
    if (row.Weight_in_kg !== null && row.Weight_in_kg !== undefined) {
      parts.push(`${row.Weight_in_kg} kg`);
    }
    if (row.stockValue !== null && row.stockValue !== undefined) {
      parts.push(`Stock: ${row.stockValue}`);
    }
    return parts.join(' · ');
  }

  protected getPrimaryImage(row: Product): string | null {
    const first = row.images?.[0]?.trim();
    if (!first || this.brokenThumbnails().has(String(row.id))) {
      return null;
    }
    return first;
  }

  protected onThumbnailError(productId: number | string): void {
    this.brokenThumbnails.update((set) => {
      const next = new Set(set);
      next.add(String(productId));
      return next;
    });
  }

  protected onFilterInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.filterText.set(value);
  }

  protected clearFilter(): void {
    this.filterText.set('');
  }

  protected onCategoryFilterChange(categoryId: string): void {
    this.selectedCategoryId.set(categoryId);
  }

  protected onSupplierFilterChange(supplierId: string): void {
    this.selectedSupplierId.set(supplierId);
  }

  protected openCreateDialog(): void {
    const dialogRef = this.dialog.open<ProductDialogComponent, ProductDialogData, boolean>(
      ProductDialogComponent,
      {
        width: '900px',
        maxWidth: '95vw',
        disableClose: true,
        data: {},
      },
    );

    dialogRef
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((saved) => {
        if (saved) {
          void this.router.navigate(['/products']);
          this.loadData();
        }
      });
  }

  protected openEditDialog(product: Product): void {
    const dialogRef = this.dialog.open<ProductDialogComponent, ProductDialogData, boolean>(
      ProductDialogComponent,
      {
        width: '900px',
        maxWidth: '95vw',
        disableClose: true,
        data: { id: product.id, item: product },
      },
    );

    dialogRef
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((saved) => {
        if (saved) {
          this.loadData();
        }
      });
  }

  protected confirmDelete(product: Product): void {
    const dialogRef = this.dialog.open<ConfirmDialogComponent, ConfirmDialogData, boolean>(
      ConfirmDialogComponent,
      {
        width: '420px',
        maxWidth: '95vw',
        data: {
          title: 'Delete Product',
          message: `Are you sure you want to delete "${product.productName}" (${product.sku})? This action cannot be undone.`,
          confirmLabel: 'Delete',
          cancelLabel: 'Cancel',
          isDestructive: true,
        },
      },
    );

    dialogRef
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((confirmed) => {
        if (confirmed) {
          this.deleteProduct(product);
        }
      });
  }

  private deleteProduct(product: Product): void {
    this.isLoading.set(true);
    this.productService
      .delete(product.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: (res) => {
          this.notification.showSuccess(
            res.message || `"${product.productName}" deleted successfully.`,
          );
          this.loadData();
        },
        error: (err: unknown) => {
          const message =
            err instanceof Error && err.message
              ? err.message
              : `Failed to delete "${product.productName}".`;
          this.notification.showError(message);
        },
      });
  }
}
