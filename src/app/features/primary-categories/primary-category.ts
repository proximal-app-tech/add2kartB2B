import { DestroyRef, Component, OnInit, effect, inject, signal, viewChild } from '@angular/core';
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
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { NotificationService } from '../../core/services/notification.service';
import {
  ConfirmDialogComponent,
  ConfirmDialogData,
} from '../../shared/components/confirm-dialog/confirm-dialog';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header';
import {
  PrimaryCategoryDialogComponent,
  PrimaryCategoryDialogData,
} from './primary-category-dialog/primary-category-dialog';
import { PrimaryCategory } from './primary-category.model';
import { PrimaryCategoryService } from './primary-category.service';

@Component({
  selector: 'app-primary-category',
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
    MatSortModule,
    MatTableModule,
    MatTooltipModule,
  ],
  templateUrl: './primary-category.html',
  styleUrl: './primary-category.css',
})
export class PrimaryCategoryComponent implements OnInit {
  private readonly categoryService = inject(PrimaryCategoryService);
  private readonly dialog = inject(MatDialog);
  private readonly notification = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  private readonly paginator = viewChild(MatPaginator);
  private readonly sort = viewChild(MatSort);

  protected readonly displayedColumns: readonly string[] = [
    'name',
    'slug',
    'description',
    'isActive',
    'actions',
  ];

  protected readonly dataSource = new MatTableDataSource<PrimaryCategory>([]);
  protected readonly isLoading = signal(false);
  protected readonly hasLoadedOnce = signal(false);
  protected readonly filterText = signal('');

  constructor() {
    this.dataSource.filterPredicate = (item, filter) => {
      const normalized = filter.trim().toLowerCase();
      const statusText = item.isActive ? 'active' : 'inactive';
      return (
        item.name.toLowerCase().includes(normalized) ||
        item.slug.toLowerCase().includes(normalized) ||
        (item.description ?? '').toLowerCase().includes(normalized) ||
        statusText.includes(normalized)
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
      this.dataSource.filter = this.filterText().trim().toLowerCase();
      this.dataSource.paginator?.firstPage();
    });
  }

  ngOnInit(): void {
    this.loadCategories();
  }

  protected loadCategories(): void {
    this.isLoading.set(true);
    this.categoryService
      .getAll()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.isLoading.set(false);
          this.hasLoadedOnce.set(true);
        }),
      )
      .subscribe({
        next: (categories) => {
          this.dataSource.data = categories;
        },
        error: (err: unknown) => {
          const message =
            err instanceof Error && err.message
              ? err.message
              : 'Failed to load primary categories.';
          this.notification.showError(message);
        },
      });
  }

  protected onFilterInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.filterText.set(value);
  }

  protected clearFilter(): void {
    this.filterText.set('');
  }

  protected openCreateDialog(): void {
    const dialogRef = this.dialog.open<
      PrimaryCategoryDialogComponent,
      PrimaryCategoryDialogData,
      boolean
    >(PrimaryCategoryDialogComponent, {
      width: '520px',
      maxWidth: '95vw',
      disableClose: true,
      data: {},
    });

    dialogRef
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((saved) => {
        if (saved) {
          void this.router.navigate(['/primary-categories']);
          this.loadCategories();
        }
      });
  }

  protected openEditDialog(category: PrimaryCategory): void {
    const dialogRef = this.dialog.open<
      PrimaryCategoryDialogComponent,
      PrimaryCategoryDialogData,
      boolean
    >(PrimaryCategoryDialogComponent, {
      width: '520px',
      maxWidth: '95vw',
      disableClose: true,
      data: { id: category.id },
    });

    dialogRef
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((saved) => {
        if (saved) {
          this.loadCategories();
        }
      });
  }

  protected confirmDelete(category: PrimaryCategory): void {
    const dialogRef = this.dialog.open<ConfirmDialogComponent, ConfirmDialogData, boolean>(
      ConfirmDialogComponent,
      {
        width: '420px',
        maxWidth: '95vw',
        data: {
          title: 'Delete Primary Category',
          message: `Are you sure you want to delete "${category.name}"? This action cannot be undone.`,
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
          this.deleteCategory(category);
        }
      });
  }

  private deleteCategory(category: PrimaryCategory): void {
    this.isLoading.set(true);
    this.categoryService
      .delete(category.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: (res) => {
          this.notification.showSuccess(
            res.message || `"${category.name}" deleted successfully.`,
          );
          this.loadCategories();
        },
        error: (err: unknown) => {
          const message =
            err instanceof Error && err.message
              ? err.message
              : `Failed to delete "${category.name}".`;
          this.notification.showError(message);
        },
      });
  }
}
