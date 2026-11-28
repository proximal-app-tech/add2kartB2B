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
import { PrimaryCategory } from '../primary-categories/primary-category.model';
import { PrimaryCategoryService } from '../primary-categories/primary-category.service';
import { Subcategory } from '../subcategories/subcategory.model';
import { SubcategoryService } from '../subcategories/subcategory.service';
import {
  ProductCategoryDialogComponent,
  ProductCategoryDialogData,
} from './product-category-dialog/product-category-dialog';
import { ProductCategory } from './product-category.model';
import { ProductCategoryService } from './product-category.service';

interface ProductCategoryFilterState {
  text: string;
  primaryCategoryId: string;
  subcategoryId: string;
}

@Component({
  selector: 'app-product-category',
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
  templateUrl: './product-category.html',
  styleUrl: './product-category.css',
})
export class ProductCategoryComponent implements OnInit {
  private readonly primaryCategoryService = inject(PrimaryCategoryService);
  private readonly subcategoryService = inject(SubcategoryService);
  private readonly productCategoryService = inject(ProductCategoryService);
  private readonly dialog = inject(MatDialog);
  private readonly notification = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  private readonly paginator = viewChild(MatPaginator);
  private readonly sort = viewChild(MatSort);

  protected readonly displayedColumns: readonly string[] = [
    'name',
    'taxonomyPath',
    'slug',
    'description',
    'isActive',
    'actions',
  ];

  protected readonly dataSource = new MatTableDataSource<ProductCategory>([]);
  protected readonly primaryCategories = signal<readonly PrimaryCategory[]>([]);
  protected readonly subcategories = signal<readonly Subcategory[]>([]);

  private readonly primaryCategoryMap = computed(
    () => new Map(this.primaryCategories().map((c) => [String(c.id), c])),
  );
  private readonly subcategoryMap = computed(
    () => new Map(this.subcategories().map((s) => [String(s.id), s])),
  );

  protected readonly isLoading = signal(false);
  protected readonly hasLoadedOnce = signal(false);
  protected readonly filterText = signal('');
  protected readonly selectedPrimaryCategoryId = signal<string>('ALL');
  protected readonly selectedSubcategoryId = signal<string>('ALL');

  protected readonly filteredSubcategoryOptions = computed(() => {
    const primaryId = this.selectedPrimaryCategoryId();
    const list = this.subcategories();
    if (primaryId === 'ALL') {
      return list;
    }
    return list.filter((sub) => String(sub.primaryCategoryId) === primaryId);
  });

  constructor() {
    this.dataSource.sortingDataAccessor = (item, property) => {
      if (property === 'taxonomyPath') {
        return this.resolveTaxonomyPath(item).toLowerCase();
      }
      const value = item[property as keyof ProductCategory];
      if (typeof value === 'boolean') {
        return value ? 1 : 0;
      }
      return typeof value === 'string' ? value.toLowerCase() : Number(value ?? 0);
    };

    this.dataSource.filterPredicate = (item, serializedFilter) => {
      const parsed = JSON.parse(serializedFilter) as ProductCategoryFilterState;

      if (parsed.primaryCategoryId !== 'ALL') {
        const itemPrimaryId = this.resolvePrimaryCategoryId(item);
        if (itemPrimaryId === null || String(itemPrimaryId) !== parsed.primaryCategoryId) {
          return false;
        }
      }

      if (
        parsed.subcategoryId !== 'ALL' &&
        String(item.subcategoryId) !== parsed.subcategoryId
      ) {
        return false;
      }

      if (!parsed.text) {
        return true;
      }

      const statusText = item.isActive ? 'active' : 'inactive';
      const taxonomy = this.resolveTaxonomyPath(item).toLowerCase();
      return (
        item.name.toLowerCase().includes(parsed.text) ||
        taxonomy.includes(parsed.text) ||
        item.slug.toLowerCase().includes(parsed.text) ||
        (item.description ?? '').toLowerCase().includes(parsed.text) ||
        statusText.includes(parsed.text)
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
      const filterState: ProductCategoryFilterState = {
        text: this.filterText().trim().toLowerCase(),
        primaryCategoryId: this.selectedPrimaryCategoryId(),
        subcategoryId: this.selectedSubcategoryId(),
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
      categories: this.primaryCategoryService.getAll().pipe(catchError(() => of([]))),
      subcategories: this.subcategoryService.getAll().pipe(catchError(() => of([]))),
      productCategories: this.productCategoryService.getAll(),
    })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.isLoading.set(false);
          this.hasLoadedOnce.set(true);
        }),
      )
      .subscribe({
        next: ({ categories, subcategories, productCategories }) => {
          this.primaryCategories.set(categories);
          this.subcategories.set(subcategories);
          this.dataSource.data = productCategories;
        },
        error: (err: unknown) => {
          const message =
            err instanceof Error && err.message
              ? err.message
              : 'Failed to load product categories.';
          this.notification.showError(message);
        },
      });
  }

  protected resolvePrimaryCategoryId(row: ProductCategory): number | string | null {
    if (row.primaryCategoryId !== undefined && row.primaryCategoryId !== null) {
      return row.primaryCategoryId;
    }
    return this.subcategoryMap().get(String(row.subcategoryId))?.primaryCategoryId ?? null;
  }

  protected resolvePrimaryCategoryName(row: ProductCategory): string {
    if (row.primaryCategoryName?.trim()) {
      return row.primaryCategoryName.trim();
    }
    const sub = this.subcategoryMap().get(String(row.subcategoryId));
    const primaryId = row.primaryCategoryId ?? sub?.primaryCategoryId;
    if (primaryId !== undefined && primaryId !== null) {
      const matched = this.primaryCategoryMap().get(String(primaryId));
      if (matched?.name) {
        return matched.name;
      }
    }
    return sub?.primaryCategoryName?.trim() || '—';
  }

  protected resolveSubcategoryName(row: ProductCategory): string {
    if (row.subcategoryName?.trim()) {
      return row.subcategoryName.trim();
    }
    return this.subcategoryMap().get(String(row.subcategoryId))?.name || '—';
  }

  protected resolveTaxonomyPath(row: ProductCategory): string {
    return `${this.resolvePrimaryCategoryName(row)} > ${this.resolveSubcategoryName(row)}`;
  }

  protected onFilterInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.filterText.set(value);
  }

  protected clearFilter(): void {
    this.filterText.set('');
  }

  protected onPrimaryCategoryFilterChange(categoryId: string): void {
    this.selectedPrimaryCategoryId.set(categoryId);

    const currentSubId = this.selectedSubcategoryId();
    if (currentSubId === 'ALL' || categoryId === 'ALL') {
      return;
    }

    const stillValid = this.filteredSubcategoryOptions().some(
      (sub) => String(sub.id) === currentSubId,
    );
    if (!stillValid) {
      this.selectedSubcategoryId.set('ALL');
    }
  }

  protected onSubcategoryFilterChange(subcategoryId: string): void {
    this.selectedSubcategoryId.set(subcategoryId);
  }

  protected openCreateDialog(): void {
    const dialogRef = this.dialog.open<
      ProductCategoryDialogComponent,
      ProductCategoryDialogData,
      boolean
    >(ProductCategoryDialogComponent, {
      width: '580px',
      maxWidth: '95vw',
      disableClose: true,
      data: {},
    });

    dialogRef
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((saved) => {
        if (saved) {
          void this.router.navigate(['/product-categories']);
          this.loadData();
        }
      });
  }

  protected openEditDialog(productCategory: ProductCategory): void {
    const dialogRef = this.dialog.open<
      ProductCategoryDialogComponent,
      ProductCategoryDialogData,
      boolean
    >(ProductCategoryDialogComponent, {
      width: '580px',
      maxWidth: '95vw',
      disableClose: true,
      data: { id: productCategory.id },
    });

    dialogRef
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((saved) => {
        if (saved) {
          this.loadData();
        }
      });
  }

  protected confirmDelete(productCategory: ProductCategory): void {
    const dialogRef = this.dialog.open<ConfirmDialogComponent, ConfirmDialogData, boolean>(
      ConfirmDialogComponent,
      {
        width: '420px',
        maxWidth: '95vw',
        data: {
          title: 'Delete Product Category',
          message: `Are you sure you want to delete "${productCategory.name}"? This action cannot be undone.`,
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
          this.deleteProductCategory(productCategory);
        }
      });
  }

  private deleteProductCategory(productCategory: ProductCategory): void {
    this.isLoading.set(true);
    this.productCategoryService
      .delete(productCategory.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: (res) => {
          this.notification.showSuccess(
            res.message || `"${productCategory.name}" deleted successfully.`,
          );
          this.loadData();
        },
        error: (err: unknown) => {
          const message =
            err instanceof Error && err.message
              ? err.message
              : `Failed to delete "${productCategory.name}".`;
          this.notification.showError(message);
        },
      });
  }
}
