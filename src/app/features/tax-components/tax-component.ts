import { Component, inject } from '@angular/core';
import { NotificationService } from '../../core/services/notification.service';
import { MasterTableComponent, TableColumn } from '../../shared/components/master-table/master-table';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header';
import { createMasterResourceState } from '../../shared/utils/master-resource';

export interface TaxComponent {
  id: number;
  code: string;
  name: string;
  taxGroupName: string;
  ratePercent: number;
  isActive: boolean;
}

@Component({
  selector: 'app-tax-component',
  imports: [PageHeaderComponent, MasterTableComponent],
  template: `
    <app-page-header
      title="Tax Components"
      subtitle="Configure individual tax components (CGST, SGST, IGST) and rates."
      actionLabel="Add Tax Component"
      (actionClick)="onAddNew()"
    />

    <app-master-table
      [columns]="columns"
      [rows]="resource.rows()"
      [loading]="resource.isLoading()"
      searchPlaceholder="Filter tax components..."
      (refreshClick)="resource.refresh()"
    />
  `,
})
export class TaxComponentComponent {
  private readonly notification = inject(NotificationService);

  protected readonly endpoint = '/tax-components';
  protected readonly columns: readonly TableColumn<TaxComponent>[] = [
    { key: 'code', label: 'Code' },
    { key: 'name', label: 'Component Name' },
    { key: 'taxGroupName', label: 'Tax Group' },
    { key: 'ratePercent', label: 'Rate (%)' },
    { key: 'isActive', label: 'Status', type: 'status' },
  ];

  protected readonly resource = createMasterResourceState<TaxComponent>(this.endpoint, [
    { id: 1, code: 'CGST-9', name: 'Central GST 9%', taxGroupName: 'GST 18% Slab', ratePercent: 9, isActive: true },
    { id: 2, code: 'SGST-9', name: 'State GST 9%', taxGroupName: 'GST 18% Slab', ratePercent: 9, isActive: true },
    { id: 3, code: 'IGST-18', name: 'Integrated GST 18%', taxGroupName: 'GST 18% Slab', ratePercent: 18, isActive: true },
  ]);

  protected onAddNew(): void {
    this.notification.showSuccess('Tax Component creation dialog will connect here.');
  }
}
