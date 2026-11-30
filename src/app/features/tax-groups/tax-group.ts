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
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { NotificationService } from '../../core/services/notification.service';
import {
  ConfirmDialogComponent,
  ConfirmDialogData,
} from '../../shared/components/confirm-dialog/confirm-dialog';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header';
import {
  TaxGroupDialogComponent,
  TaxGroupDialogData,
} from './tax-group-dialog/tax-group-dialog';
import { TaxGroup } from './tax-group.model';
import { TaxGroupService } from './tax-group.service';

@Component({
  selector: 'app-tax-group',
  imports: [
    RouterLink,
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
  templateUrl: './tax-group.html',
  styleUrl: './tax-group.css',
})
export class TaxGroupComponent implements OnInit {
  private readonly taxGroupService = inject(TaxGroupService);
  private readonly dialog = inject(MatDialog);
  private readonly notification = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  private readonly paginator = viewChild(MatPaginator);
  private readonly sort = viewChild(MatSort);

  protected readonly displayedColumns: readonly string[] = [
    'taxCode',
    'taxName',
    'isActive',
    'actions',
  ];

  protected readonly dataSource = new MatTableDataSource<TaxGroup>([]);
  protected readonly isLoading = signal(false);
  protected readonly hasLoadedOnce = signal(false);
  protected readonly filterText = signal('');

  constructor() {
    this.dataSource.filterPredicate = (item, filter) => {
      const normalized = filter.trim().toLowerCase();
      const statusText = item.isActive ? 'active' : 'inactive';
      return (
        item.taxCode.toLowerCase().includes(normalized) ||
        item.taxName.toLowerCase().includes(normalized) ||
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
    this.loadTaxGroups();
  }

  protected loadTaxGroups(): void {
    this.isLoading.set(true);
    this.taxGroupService
      .getAll()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.isLoading.set(false);
          this.hasLoadedOnce.set(true);
        }),
      )
      .subscribe({
        next: (taxGroups) => {
          this.dataSource.data = taxGroups;
        },
        error: (err: unknown) => {
          const message =
            err instanceof Error && err.message ? err.message : 'Failed to load tax groups.';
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
    const dialogRef = this.dialog.open<TaxGroupDialogComponent, TaxGroupDialogData, boolean>(
      TaxGroupDialogComponent,
      {
        width: '480px',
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
          void this.router.navigate(['/tax-groups']);
          this.loadTaxGroups();
        }
      });
  }

  protected openEditDialog(taxGroup: TaxGroup): void {
    const dialogRef = this.dialog.open<TaxGroupDialogComponent, TaxGroupDialogData, boolean>(
      TaxGroupDialogComponent,
      {
        width: '480px',
        maxWidth: '95vw',
        disableClose: true,
        data: { id: taxGroup.id },
      },
    );

    dialogRef
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((saved) => {
        if (saved) {
          this.loadTaxGroups();
        }
      });
  }

  protected confirmDelete(taxGroup: TaxGroup): void {
    const dialogRef = this.dialog.open<ConfirmDialogComponent, ConfirmDialogData, boolean>(
      ConfirmDialogComponent,
      {
        width: '420px',
        maxWidth: '95vw',
        data: {
          title: 'Delete Tax Group',
          message: `Are you sure you want to delete "${taxGroup.taxName}" (${taxGroup.taxCode})? This action cannot be undone.`,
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
          this.deleteTaxGroup(taxGroup);
        }
      });
  }

  private deleteTaxGroup(taxGroup: TaxGroup): void {
    this.isLoading.set(true);
    this.taxGroupService
      .delete(taxGroup.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: (res) => {
          this.notification.showSuccess(
            res.message || `"${taxGroup.taxName}" deleted successfully.`,
          );
          this.loadTaxGroups();
        },
        error: (err: unknown) => {
          const message =
            err instanceof Error && err.message
              ? err.message
              : `Failed to delete "${taxGroup.taxName}".`;
          this.notification.showError(message);
        },
      });
  }
}
