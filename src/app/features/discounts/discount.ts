import { DatePipe } from '@angular/common';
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
import { Product } from '../products/product.model';
import { ProductService } from '../products/product.service';
import {
  DiscountDialogComponent,
  DiscountDialogData,
} from './discount-dialog/discount-dialog';
import { Discount, DiscountType } from './discount.model';
import { DiscountService } from './discount.service';

export type DiscountStatusFilter = 'ALL' | 'ACTIVE' | 'SCHEDULED_EXPIRED';

interface DiscountFilterState {
  text: string;
  statusFilter: DiscountStatusFilter;
}

@Component({
  selector: 'app-discount',
  imports: [
    DatePipe,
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
  templateUrl: './discount.html',
  styleUrl: './discount.css',
})
export class DiscountComponent implements OnInit {
  private readonly discountService = inject(DiscountService);
  private readonly productService = inject(ProductService);
  private readonly dialog = inject(MatDialog);
  private readonly notification = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  private readonly paginator = viewChild(MatPaginator);
  private readonly sort = viewChild(MatSort);

  protected readonly DiscountType = DiscountType;
  protected readonly displayedColumns: readonly string[] = [
    'discountName',
    'discountType',
    'discountValue',
    'validityPeriod',
    'autoDiscountProducts',
    'isActive',
    'actions',
  ];

  protected readonly dataSource = new MatTableDataSource<Discount>([]);
  protected readonly products = signal<readonly Product[]>([]);
  private readonly productByIdMap = computed(
    () => new Map(this.products().map((product) => [String(product.id), product])),
  );

  protected readonly isLoading = signal(false);
  protected readonly hasLoadedOnce = signal(false);
  protected readonly filterText = signal('');
  protected readonly selectedStatusFilter = signal<DiscountStatusFilter>('ALL');

  constructor() {
    this.dataSource.sortingDataAccessor = (item, property) => {
      if (property === 'validityPeriod') {
        const parsed = Date.parse(item.startDate);
        return Number.isNaN(parsed) ? 0 : parsed;
      }
      if (property === 'autoDiscountProducts') {
        return this.getLinkedProducts(item).length;
      }
      if (property === 'isActive') {
        return item.isActive ? 1 : 0;
      }
      const value = item[property as keyof Discount];
      return typeof value === 'string' ? value.toLowerCase() : Number(value ?? 0);
    };

    this.dataSource.filterPredicate = (item, serializedFilter) => {
      const parsed = JSON.parse(serializedFilter) as DiscountFilterState;

      if (parsed.statusFilter !== 'ALL') {
        const currentlyActive = this.isCurrentlyActive(item);
        if (parsed.statusFilter === 'ACTIVE' && !currentlyActive) {
          return false;
        }
        if (parsed.statusFilter === 'SCHEDULED_EXPIRED' && currentlyActive) {
          return false;
        }
      }

      if (!parsed.text) {
        return true;
      }

      const typeLabel = this.formatDiscountType(item.discountType).toLowerCase();
      const valueLabel = this.formatDiscountValue(item).toLowerCase();
      const statusText = item.isActive ? 'active' : 'inactive';
      const linkedNames = this.getLinkedProducts(item)
        .map((p) => `${p.productName} ${p.sku}`.toLowerCase())
        .join(' ');

      return (
        item.discountName.toLowerCase().includes(parsed.text) ||
        typeLabel.includes(parsed.text) ||
        valueLabel.includes(parsed.text) ||
        statusText.includes(parsed.text) ||
        linkedNames.includes(parsed.text)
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
      const filterState: DiscountFilterState = {
        text: this.filterText().trim().toLowerCase(),
        statusFilter: this.selectedStatusFilter(),
      };
      this.dataSource.filter = JSON.stringify(filterState);
      this.dataSource.paginator?.firstPage();
    });
  }

  ngOnInit(): void {
    this.loadDiscounts();
  }

  protected loadDiscounts(): void {
    this.isLoading.set(true);
    forkJoin({
      products: this.productService.getAll().pipe(catchError(() => of([]))),
      discounts: this.discountService.getAll(),
    })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.isLoading.set(false);
          this.hasLoadedOnce.set(true);
        }),
      )
      .subscribe({
        next: ({ products, discounts }) => {
          this.products.set(products);
          this.dataSource.data = discounts;
        },
        error: (err: unknown) => {
          const message =
            err instanceof Error && err.message ? err.message : 'Failed to load discounts.';
          this.notification.showError(message);
        },
      });
  }

  protected getLinkedProducts(discount: Discount): readonly Product[] {
    const byId = this.productByIdMap();
    const seen = new Set<string>();
    const linked: Product[] = [];

    for (const product of this.products()) {
      if (
        product.autoDiscountId !== null &&
        product.autoDiscountId !== undefined &&
        String(product.autoDiscountId) === String(discount.id)
      ) {
        const key = String(product.id);
        if (!seen.has(key)) {
          seen.add(key);
          linked.push(product);
        }
      }
    }

    for (const rawId of discount.autoDiscountProducts ?? []) {
      const key = String(rawId);
      if (seen.has(key)) {
        continue;
      }
      seen.add(key);
      const matched = byId.get(key);
      if (matched) {
        linked.push(matched);
      } else {
        linked.push({
          id: rawId,
          supplierID: '',
          productName: `Product #${rawId}`,
          sku: '',
          globalIdentifier: '',
          brandName: '',
          productCategoryId: '',
          shortDescription: '',
          longDescription: '',
          keyFeatures: [],
          images: [],
          productVideos: [],
          variantValue: 0,
          unitOfMeasure: '',
          price: 0,
          autoDiscountId: discount.id,
          isReturnEligible: false,
          returnConditions: [],
          isExchangeEligible: false,
          exchangeConditions: [],
          isActive: true,
        });
      }
    }

    return linked;
  }

  protected formatDiscountType(type: DiscountType): string {
    return type === DiscountType.Flat ? 'Flat' : 'Percentage';
  }

  protected formatDiscountValue(discount: Discount): string {
    return discount.discountType === DiscountType.Flat
      ? `₹${discount.discountValue}`
      : `${discount.discountValue}%`;
  }

  protected onFilterInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.filterText.set(value);
  }

  protected clearFilter(): void {
    this.filterText.set('');
  }

  protected onStatusFilterChange(statusFilter: DiscountStatusFilter): void {
    this.selectedStatusFilter.set(statusFilter);
  }

  protected openCreateDialog(): void {
    const dialogRef = this.dialog.open<DiscountDialogComponent, DiscountDialogData, boolean>(
      DiscountDialogComponent,
      {
        width: '620px',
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
          void this.router.navigate(['/discounts']);
          this.loadDiscounts();
        }
      });
  }

  protected openEditDialog(discount: Discount): void {
    const dialogRef = this.dialog.open<DiscountDialogComponent, DiscountDialogData, boolean>(
      DiscountDialogComponent,
      {
        width: '620px',
        maxWidth: '95vw',
        disableClose: true,
        data: { id: discount.id, item: discount },
      },
    );

    dialogRef
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((saved) => {
        if (saved) {
          this.loadDiscounts();
        }
      });
  }

  protected confirmDelete(discount: Discount): void {
    const dialogRef = this.dialog.open<ConfirmDialogComponent, ConfirmDialogData, boolean>(
      ConfirmDialogComponent,
      {
        width: '420px',
        maxWidth: '95vw',
        data: {
          title: 'Delete Discount',
          message: `Are you sure you want to delete "${discount.discountName}"? This action cannot be undone.`,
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
          this.deleteDiscount(discount);
        }
      });
  }

  private isCurrentlyActive(discount: Discount): boolean {
    if (!discount.isActive) {
      return false;
    }

    const nowMs = Date.now();
    const startMs = discount.startDate ? Date.parse(discount.startDate) : Number.NaN;
    const endMs = discount.endDate ? Date.parse(discount.endDate) : Number.NaN;

    if (!Number.isNaN(startMs) && startMs > nowMs) {
      return false;
    }
    if (!Number.isNaN(endMs) && endMs < nowMs) {
      return false;
    }
    return true;
  }

  private deleteDiscount(discount: Discount): void {
    this.isLoading.set(true);
    this.discountService
      .delete(discount.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: (res) => {
          this.notification.showSuccess(
            res.message || `"${discount.discountName}" deleted successfully.`,
          );
          this.loadDiscounts();
        },
        error: (err: unknown) => {
          const message =
            err instanceof Error && err.message
              ? err.message
              : `Failed to delete "${discount.discountName}".`;
          this.notification.showError(message);
        },
      });
  }
}
