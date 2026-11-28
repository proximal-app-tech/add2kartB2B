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
import {
  SubcategoryDialogComponent,
  SubcategoryDialogData,
} from './subcategory-dialog/subcategory-dialog';
import { Subcategory } from './subcategory.model';
import { SubcategoryService } from './subcategory.service';

interface SubcategoryFilterState {
  text: string;
  primaryCategoryId: string;
}

@Component({
  selector: 'app-subcategory',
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
  templateUrl: './subcategory.html',
  styleUrl: './subcategory.css',
})
export class SubcategoryComponent implements OnInit {
  private readonly subcategoryService = inject(SubcategoryService);
  private readonly primaryCategoryService = inject(PrimaryCategoryService);
  private readonly dialog = inject(MatDialog);
  private readonly notification = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  private readonly paginator = viewChild(MatPaginator);
  private readonly sort = viewChild(MatSort);

  protected readonly displayedColumns: readonly string[] = [
    'name',
    'primaryCategoryName',
    'slug',
    'description',
    'isActive',
    'actions',
  ];

  protected readonly dataSource = new MatTableDataSource<Subcategory>([]);
  protected readonly primaryCategories = signal<readonly PrimaryCategory[]>([]);
  private readonly primaryCategoryMap = computed(
    () => new Map(this.primaryCategories().map((c) => [String(c.id), c.name])),
  );

  protected readonly isLoading = signal(false);
  protected readonly hasLoadedOnce = signal(false);
  protected readonly filterText = signal('');
  protected readonly selectedPrimaryCategoryId = signal<string>('ALL');

  constructor() {
    this.dataSource.sortingDataAccessor = (item, property) => {
      if (property === 'primaryCategoryName') {
        return this.resolvePrimaryCategoryName(item).toLowerCase();
      }
      const value = item[property as keyof Subcategory];
      if (typeof value === 'boolean') {
        return value ? 1 : 0;
      }
      return typeof value === 'string' ? value.toLowerCase() : Number(value ?? 0);
    };

    this.dataSource.filterPredicate = (item, serializedFilter) => {
      const parsed = JSON.parse(serializedFilter) as SubcategoryFilterState;
      const matchesCategory =
        parsed.primaryCategoryId === 'ALL' ||
        String(item.primaryCategoryId) === parsed.primaryCategoryId;

      if (!matchesCategory) {
        return false;
      }

      if (!parsed.text) {
        return true;
      }

      const statusText = item.isActive ? 'active' : 'inactive';
      const parentName = this.resolvePrimaryCategoryName(item).toLowerCase();
      return (
        item.name.toLowerCase().includes(parsed.text) ||
        parentName.includes(parsed.text) ||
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
      const filterState: SubcategoryFilterState = {
        text: this.filterText().trim().toLowerCase(),
        primaryCategoryId: this.selectedPrimaryCategoryId(),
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
      subcategories: this.subcategoryService.getAll(),
    })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.isLoading.set(false);
          this.hasLoadedOnce.set(true);
        }),
      )
      .subscribe({
        next: ({ categories, subcategories }) => {
          this.primaryCategories.set(categories);
          this.dataSource.data = subcategories;
        },
        error: (err: unknown) => {
          const message =
            err instanceof Error && err.message ? err.message : 'Failed to load subcategories.';
          this.notification.showError(message);
        },
      });
  }

  protected resolvePrimaryCategoryName(row: Subcategory): string {
    return (
      row.primaryCategoryName?.trim() ||
      this.primaryCategoryMap().get(String(row.primaryCategoryId)) ||
      '—'
    );
  }

  protected onFilterInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.filterText.set(value);
  }

  protected clearFilter(): void {
    this.filterText.set('');
  }

  protected onCategoryFilterChange(categoryId: string): void {
    this.selectedPrimaryCategoryId.set(categoryId);
  }

  protected openCreateDialog(): void {
    const dialogRef = this.dialog.open<SubcategoryDialogComponent, SubcategoryDialogData, boolean>(
      SubcategoryDialogComponent,
      {
        width: '540px',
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
          void this.router.navigate(['/subcategories']);
          this.loadData();
        }
      });
  }

  protected openEditDialog(subcategory: Subcategory): void {
    const dialogRef = this.dialog.open<SubcategoryDialogComponent, SubcategoryDialogData, boolean>(
      SubcategoryDialogComponent,
      {
        width: '540px',
        maxWidth: '95vw',
        disableClose: true,
        data: { id: subcategory.id },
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

  protected confirmDelete(subcategory: Subcategory): void {
    const dialogRef = this.dialog.open<ConfirmDialogComponent, ConfirmDialogData, boolean>(
      ConfirmDialogComponent,
      {
        width: '420px',
        maxWidth: '95vw',
        data: {
          title: 'Delete Subcategory',
          message: `Are you sure you want to delete "${subcategory.name}"? This action cannot be undone.`,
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
          this.deleteSubcategory(subcategory);
        }
      });
  }

  private deleteSubcategory(subcategory: Subcategory): void {
    this.isLoading.set(true);
    this.subcategoryService
      .delete(subcategory.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: (res) => {
          this.notification.showSuccess(
            res.message || `"${subcategory.name}" deleted successfully.`,
          );
          this.loadData();
        },
        error: (err: unknown) => {
          const message =
            err instanceof Error && err.message
              ? err.message
              : `Failed to delete "${subcategory.name}".`;
          this.notification.showError(message);
        },
      });
  }
}
