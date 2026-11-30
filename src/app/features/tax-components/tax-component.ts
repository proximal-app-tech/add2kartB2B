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
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, finalize, forkJoin, of } from 'rxjs';
import { NotificationService } from '../../core/services/notification.service';
import {
  ConfirmDialogComponent,
  ConfirmDialogData,
} from '../../shared/components/confirm-dialog/confirm-dialog';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header';
import { TaxGroup } from '../tax-groups/tax-group.model';
import { TaxGroupService } from '../tax-groups/tax-group.service';
import {
  TaxComponentDialogComponent,
  TaxComponentDialogData,
} from './tax-component-dialog/tax-component-dialog';
import { TaxComponent } from './tax-component.model';
import { TaxComponentService } from './tax-component.service';

interface TaxComponentFilterState {
  text: string;
  taxGroupId: string;
}

@Component({
  selector: 'app-tax-component',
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
  templateUrl: './tax-component.html',
  styleUrl: './tax-component.css',
})
export class TaxComponentComponent implements OnInit {
  private readonly taxGroupService = inject(TaxGroupService);
  private readonly taxComponentService = inject(TaxComponentService);
  private readonly dialog = inject(MatDialog);
  private readonly notification = inject(NotificationService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  private readonly paginator = viewChild(MatPaginator);
  private readonly sort = viewChild(MatSort);

  protected readonly displayedColumns: readonly string[] = [
    'componentCode',
    'componentName',
    'taxGroupName',
    'ratePercent',
    'sortOrder',
    'actions',
  ];

  protected readonly dataSource = new MatTableDataSource<TaxComponent>([]);
  protected readonly taxGroups = signal<readonly TaxGroup[]>([]);
  private readonly taxGroupMap = computed(
    () => new Map(this.taxGroups().map((group) => [String(group.id), group])),
  );

  protected readonly isLoading = signal(false);
  protected readonly hasLoadedOnce = signal(false);
  protected readonly filterText = signal('');
  protected readonly selectedTaxGroupId = signal<string>('ALL');

  constructor() {
    this.dataSource.sortingDataAccessor = (item, property) => {
      if (property === 'taxGroupName') {
        return this.resolveTaxGroupLabel(item).toLowerCase();
      }
      const value = item[property as keyof TaxComponent];
      return typeof value === 'string' ? value.toLowerCase() : Number(value ?? 0);
    };

    this.dataSource.filterPredicate = (item, serializedFilter) => {
      const parsed = JSON.parse(serializedFilter) as TaxComponentFilterState;
      const matchesGroup =
        parsed.taxGroupId === 'ALL' || String(item.taxGroupId) === parsed.taxGroupId;

      if (!matchesGroup) {
        return false;
      }

      if (!parsed.text) {
        return true;
      }

      const groupLabel = this.resolveTaxGroupLabel(item).toLowerCase();
      return (
        item.componentCode.toLowerCase().includes(parsed.text) ||
        item.componentName.toLowerCase().includes(parsed.text) ||
        groupLabel.includes(parsed.text) ||
        String(item.ratePercent).includes(parsed.text)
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
      const filterState: TaxComponentFilterState = {
        text: this.filterText().trim().toLowerCase(),
        taxGroupId: this.selectedTaxGroupId(),
      };
      this.dataSource.filter = JSON.stringify(filterState);
      this.dataSource.paginator?.firstPage();
    });
  }

  ngOnInit(): void {
    this.route.queryParamMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        const queryGroupId = params.get('taxGroupId');
        if (queryGroupId) {
          this.selectedTaxGroupId.set(queryGroupId);
        }
      });

    this.loadData();
  }

  protected loadData(): void {
    this.isLoading.set(true);

    forkJoin({
      taxGroups: this.taxGroupService.getAll().pipe(catchError(() => of([]))),
      components: this.taxComponentService.getAll(),
    })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.isLoading.set(false);
          this.hasLoadedOnce.set(true);
        }),
      )
      .subscribe({
        next: ({ taxGroups, components }) => {
          this.taxGroups.set(taxGroups);
          this.dataSource.data = [...components].sort((a, b) => {
            const groupCompare = String(a.taxGroupId).localeCompare(
              String(b.taxGroupId),
              undefined,
              { numeric: true },
            );
            if (groupCompare !== 0) {
              return groupCompare;
            }
            return Number(a.sortOrder ?? 0) - Number(b.sortOrder ?? 0);
          });
        },
        error: (err: unknown) => {
          const message =
            err instanceof Error && err.message ? err.message : 'Failed to load tax components.';
          this.notification.showError(message);
        },
      });
  }

  protected resolveTaxGroupLabel(row: TaxComponent): string {
    if (row.taxGroupName?.trim()) {
      return row.taxGroupName.trim();
    }
    const group = this.taxGroupMap().get(String(row.taxGroupId));
    if (group) {
      return `${group.taxName} (${group.taxCode})`;
    }
    return row.taxGroupId !== undefined && row.taxGroupId !== null
      ? `Group #${row.taxGroupId}`
      : '—';
  }

  protected onFilterInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.filterText.set(value);
  }

  protected clearFilter(): void {
    this.filterText.set('');
  }

  protected onTaxGroupFilterChange(taxGroupId: string): void {
    this.selectedTaxGroupId.set(taxGroupId);
  }

  protected openCreateDialog(): void {
    const activeFilter = this.selectedTaxGroupId();
    const defaultTaxGroupId = activeFilter !== 'ALL' ? activeFilter : undefined;

    const dialogRef = this.dialog.open<
      TaxComponentDialogComponent,
      TaxComponentDialogData,
      boolean
    >(TaxComponentDialogComponent, {
      width: '560px',
      maxWidth: '95vw',
      disableClose: true,
      data: { defaultTaxGroupId },
    });

    dialogRef
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((saved) => {
        if (saved) {
          void this.router.navigate(['/tax-components']);
          this.loadData();
        }
      });
  }

  protected openEditDialog(component: TaxComponent): void {
    const dialogRef = this.dialog.open<
      TaxComponentDialogComponent,
      TaxComponentDialogData,
      boolean
    >(TaxComponentDialogComponent, {
      width: '560px',
      maxWidth: '95vw',
      disableClose: true,
      data: { id: component.id, item: component },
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

  protected confirmDelete(component: TaxComponent): void {
    const dialogRef = this.dialog.open<ConfirmDialogComponent, ConfirmDialogData, boolean>(
      ConfirmDialogComponent,
      {
        width: '420px',
        maxWidth: '95vw',
        data: {
          title: 'Delete Tax Component',
          message: `Are you sure you want to delete "${component.componentName}" (${component.componentCode})? This action cannot be undone.`,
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
          this.deleteTaxComponent(component);
        }
      });
  }

  private deleteTaxComponent(component: TaxComponent): void {
    this.isLoading.set(true);
    this.taxComponentService
      .delete(component.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: (res) => {
          this.notification.showSuccess(
            res.message || `"${component.componentName}" deleted successfully.`,
          );
          this.loadData();
        },
        error: (err: unknown) => {
          const message =
            err instanceof Error && err.message
              ? err.message
              : `Failed to delete "${component.componentName}".`;
          this.notification.showError(message);
        },
      });
  }
}
