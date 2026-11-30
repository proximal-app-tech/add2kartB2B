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
import { PageHeaderComponent } from '../../shared/components/page-header/page-header';
import { Product } from '../products/product.model';
import { ProductService } from '../products/product.service';
import {
  SupplierDialogComponent,
  SupplierDialogData,
} from './supplier-dialog/supplier-dialog';
import { Supplier } from './supplier.model';
import { SupplierService } from './supplier.service';

export type FssaiFilter = 'ALL' | 'CERTIFIED' | 'NON_CERTIFIED';

interface SupplierFilterState {
  text: string;
  fssaiFilter: FssaiFilter;
}

@Component({
  selector: 'app-supplier',
  imports: [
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
  templateUrl: './supplier.html',
  styleUrl: './supplier.css',
})
export class SupplierComponent implements OnInit {
  private readonly supplierService = inject(SupplierService);
  private readonly productService = inject(ProductService);
  private readonly dialog = inject(MatDialog);
  private readonly notification = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  private readonly paginator = viewChild(MatPaginator);
  private readonly sort = viewChild(MatSort);

  protected readonly displayedColumns: readonly string[] = [
    'supplier',
    'location',
    'contact',
    'compliance',
    'linkedProducts',
    'actions',
  ];

  protected readonly dataSource = new MatTableDataSource<Supplier>([]);
  protected readonly products = signal<readonly Product[]>([]);
  private readonly productByIdMap = computed(
    () => new Map(this.products().map((product) => [String(product.id), product])),
  );

  protected readonly isLoading = signal(false);
  protected readonly hasLoadedOnce = signal(false);
  protected readonly filterText = signal('');
  protected readonly selectedFssaiFilter = signal<FssaiFilter>('ALL');

  constructor() {
    this.dataSource.sortingDataAccessor = (item, property) => {
      switch (property) {
        case 'supplier':
          return (item.tradingName || item.supplierLegalName).toLowerCase();
        case 'location':
          return `${item.corporateCity} ${item.corporateState}`.toLowerCase();
        case 'contact':
          return item.accountManager.toLowerCase();
        case 'compliance':
          return item.taxIdentificationNumber.toLowerCase();
        case 'linkedProducts':
          return this.resolveLinkedProductNames(item).length;
        default: {
          const value = item[property as keyof Supplier];
          return typeof value === 'string' ? value.toLowerCase() : Number(value ?? 0);
        }
      }
    };

    this.dataSource.filterPredicate = (item, serializedFilter) => {
      const parsed = JSON.parse(serializedFilter) as SupplierFilterState;

      if (parsed.fssaiFilter === 'CERTIFIED' && !item.isFSSAICertification) {
        return false;
      }
      if (parsed.fssaiFilter === 'NON_CERTIFIED' && item.isFSSAICertification) {
        return false;
      }

      if (!parsed.text) {
        return true;
      }

      return (
        item.supplierLegalName.toLowerCase().includes(parsed.text) ||
        item.tradingName.toLowerCase().includes(parsed.text) ||
        item.corporateCity.toLowerCase().includes(parsed.text) ||
        item.corporateState.toLowerCase().includes(parsed.text) ||
        item.accountManager.toLowerCase().includes(parsed.text) ||
        item.taxIdentificationNumber.toLowerCase().includes(parsed.text)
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
      const filterState: SupplierFilterState = {
        text: this.filterText().trim().toLowerCase(),
        fssaiFilter: this.selectedFssaiFilter(),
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
      products: this.productService.getAll().pipe(catchError(() => of([]))),
      suppliers: this.supplierService.getAll(),
    })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.isLoading.set(false);
          this.hasLoadedOnce.set(true);
        }),
      )
      .subscribe({
        next: ({ products, suppliers }) => {
          this.products.set(products);
          this.dataSource.data = suppliers;
        },
        error: (err: unknown) => {
          const message =
            err instanceof Error && err.message ? err.message : 'Failed to load suppliers.';
          this.notification.showError(message);
        },
      });
  }

  protected resolveLinkedProductNames(supplier: Supplier): string[] {
    const byId = this.productByIdMap();
    const seen = new Set<string>();
    const names: string[] = [];

    for (const inlineProduct of supplier.products ?? []) {
      const key = String(inlineProduct.id);
      if (!seen.has(key)) {
        seen.add(key);
        names.push(inlineProduct.productName || `Product #${key}`);
      }
    }

    for (const rawId of supplier.productIds ?? []) {
      const key = String(rawId);
      if (seen.has(key)) {
        continue;
      }
      seen.add(key);
      const matched = byId.get(key);
      names.push(matched ? matched.productName : `Product #${key}`);
    }

    for (const product of this.products()) {
      if (String(product.supplierID) === String(supplier.id)) {
        const key = String(product.id);
        if (!seen.has(key)) {
          seen.add(key);
          names.push(product.productName);
        }
      }
    }

    return names;
  }

  protected formatProductCountLabel(names: readonly string[]): string {
    if (names.length === 0) {
      return 'None';
    }
    return names.length === 1 ? '1 product' : `${names.length} products`;
  }

  protected formatProductTooltip(names: readonly string[]): string {
    return names.length > 0 ? names.join(', ') : 'No linked products';
  }

  protected onFilterInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.filterText.set(value);
  }

  protected clearFilter(): void {
    this.filterText.set('');
  }

  protected onFssaiFilterChange(filter: FssaiFilter): void {
    this.selectedFssaiFilter.set(filter);
  }

  protected openCreateDialog(): void {
    const dialogRef = this.dialog.open<SupplierDialogComponent, SupplierDialogData, boolean>(
      SupplierDialogComponent,
      {
        width: '880px',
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
          void this.router.navigate(['/suppliers']);
          this.loadData();
        }
      });
  }

  protected openEditDialog(supplier: Supplier): void {
    const dialogRef = this.dialog.open<SupplierDialogComponent, SupplierDialogData, boolean>(
      SupplierDialogComponent,
      {
        width: '880px',
        maxWidth: '95vw',
        disableClose: true,
        data: { id: supplier.id, item: supplier },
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
}
