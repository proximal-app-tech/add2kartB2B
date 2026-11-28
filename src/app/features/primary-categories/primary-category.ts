import { Component, inject } from '@angular/core';
import { NotificationService } from '../../core/services/notification.service';
import { MasterTableComponent, TableColumn } from '../../shared/components/master-table/master-table';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header';
import { createMasterResourceState } from '../../shared/utils/master-resource';

export interface PrimaryCategory {
  id: number;
  code: string;
  name: string;
  displayOrder: number;
  isActive: boolean;
}

@Component({
  selector: 'app-primary-category',
  imports: [PageHeaderComponent, MasterTableComponent],
  template: `
    <app-page-header
      title="Primary Categories"
      subtitle="Manage top-level product catalog divisions and root groupings."
      actionLabel="Add Primary Category"
      (actionClick)="onAddNew()"
    />

    <app-master-table
      [columns]="columns"
      [rows]="resource.rows()"
      [loading]="resource.isLoading()"
      searchPlaceholder="Filter primary categories..."
      (refreshClick)="resource.refresh()"
    />
  `,
})
export class PrimaryCategoryComponent {
  private readonly notification = inject(NotificationService);

  protected readonly endpoint = '/primary-categories';
  protected readonly columns: readonly TableColumn<PrimaryCategory>[] = [
    { key: 'code', label: 'Code' },
    { key: 'name', label: 'Category Name' },
    { key: 'displayOrder', label: 'Order' },
    { key: 'isActive', label: 'Status', type: 'status' },
  ];

  protected readonly resource = createMasterResourceState<PrimaryCategory>(this.endpoint, [
    { id: 1, code: 'CAT-ELC', name: 'Electronics & Appliances', displayOrder: 1, isActive: true },
    { id: 2, code: 'CAT-FMCG', name: 'FMCG & Staples', displayOrder: 2, isActive: true },
    { id: 3, code: 'CAT-IND', name: 'Industrial Supplies', displayOrder: 3, isActive: false },
  ]);

  protected onAddNew(): void {
    this.notification.showSuccess('Primary Category creation dialog will connect here.');
  }
}
