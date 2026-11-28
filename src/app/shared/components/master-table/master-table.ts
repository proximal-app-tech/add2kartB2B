import { Component, computed, effect, input, output, signal, viewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';

export interface TableColumn<T extends object> {
  key: keyof T & string;
  label: string;
  type?: 'text' | 'status';
}

@Component({
  selector: 'app-master-table',
  imports: [
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatPaginatorModule,
    MatProgressBarModule,
    MatTableModule,
    MatTooltipModule,
  ],
  templateUrl: './master-table.html',
  styleUrl: './master-table.css',
})
export class MasterTableComponent<T extends object> {
  readonly columns = input.required<readonly TableColumn<T>[]>();
  readonly rows = input.required<readonly T[]>();
  readonly searchPlaceholder = input<string>('Search records...');
  readonly loading = input<boolean>(false);
  readonly emptyMessage = input<string>('No matching records found.');

  readonly refreshClick = output<void>();

  private readonly paginator = viewChild(MatPaginator);

  protected readonly filterText = signal('');
  protected readonly dataSource = new MatTableDataSource<T>([]);
  protected readonly displayedColumns = computed(() => this.columns().map((col) => col.key));

  constructor() {
    effect(() => {
      this.dataSource.data = [...this.rows()];
      const paginatorInstance = this.paginator();
      if (paginatorInstance && this.dataSource.paginator !== paginatorInstance) {
        this.dataSource.paginator = paginatorInstance;
      }
    });

    effect(() => {
      this.dataSource.filter = this.filterText().trim().toLowerCase();
      this.dataSource.paginator?.firstPage();
    });
  }

  protected onFilterInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.filterText.set(value);
  }

  protected clearFilter(): void {
    this.filterText.set('');
  }

  protected formatCellValue(row: T, key: keyof T & string): string {
    const value = row[key];
    if (value === null || value === undefined) {
      return '—';
    }
    if (typeof value === 'boolean') {
      return value ? 'Active' : 'Inactive';
    }
    return String(value);
  }

  protected isStatusActive(row: T, key: keyof T & string): boolean {
    const value = row[key];
    if (typeof value === 'boolean') {
      return value;
    }
    return String(value).toLowerCase() === 'active';
  }
}
