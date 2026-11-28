import { Component, inject } from '@angular/core';
import { NotificationService } from '../../core/services/notification.service';
import { MasterTableComponent, TableColumn } from '../../shared/components/master-table/master-table';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header';
import { createMasterResourceState } from '../../shared/utils/master-resource';

export interface TaxGroup {
  id: number;
  code: string;
  name: string;
  totalRatePercent: number;
  isActive: boolean;
}

@Component({
  selector: 'app-tax-group',
  imports: [PageHeaderComponent, MasterTableComponent],
  template: `
    <app-page-header
      title="Tax Groups"
      subtitle="Define composite tax slabs for B2B invoicing and compliance."
      actionLabel="Add Tax Group"
      (actionClick)="onAddNew()"
    />

    <app-master-table
      [columns]="columns"
      [rows]="resource.rows()"
      [loading]="resource.isLoading()"
      searchPlaceholder="Filter tax groups..."
      (refreshClick)="resource.refresh()"
    />
  `,
})
export class TaxGroupComponent {
  private readonly notification = inject(NotificationService);

  protected readonly endpoint = '/tax-groups';
  protected readonly columns: readonly TableColumn<TaxGroup>[] = [
    { key: 'code', label: 'Code' },
    { key: 'name', label: 'Tax Group Name' },
    { key: 'totalRatePercent', label: 'Total Rate (%)' },
    { key: 'isActive', label: 'Status', type: 'status' },
  ];

  protected readonly resource = createMasterResourceState<TaxGroup>(this.endpoint, [
    { id: 1, code: 'GST-5', name: 'GST 5% Slab', totalRatePercent: 5, isActive: true },
    { id: 2, code: 'GST-12', name: 'GST 12% Slab', totalRatePercent: 12, isActive: true },
    { id: 3, code: 'GST-18', name: 'GST 18% Slab', totalRatePercent: 18, isActive: true },
  ]);

  protected onAddNew(): void {
    this.notification.showSuccess('Tax Group creation dialog will connect here.');
  }
}
