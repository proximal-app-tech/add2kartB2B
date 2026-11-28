import { Component, inject } from '@angular/core';
import { NotificationService } from '../../core/services/notification.service';
import { MasterTableComponent, TableColumn } from '../../shared/components/master-table/master-table';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header';
import { createMasterResourceState } from '../../shared/utils/master-resource';

export interface Discount {
  id: number;
  code: string;
  name: string;
  discountType: string;
  valueLabel: string;
  isActive: boolean;
}

@Component({
  selector: 'app-discount',
  imports: [PageHeaderComponent, MasterTableComponent],
  template: `
    <app-page-header
      title="Discounts"
      subtitle="Configure promotional codes, bulk tier rebates, and pricing rules."
      actionLabel="Add Discount"
      (actionClick)="onAddNew()"
    />

    <app-master-table
      [columns]="columns"
      [rows]="resource.rows()"
      [loading]="resource.isLoading()"
      searchPlaceholder="Filter discounts..."
      (refreshClick)="resource.refresh()"
    />
  `,
})
export class DiscountComponent {
  private readonly notification = inject(NotificationService);

  protected readonly endpoint = '/discounts';
  protected readonly columns: readonly TableColumn<Discount>[] = [
    { key: 'code', label: 'Promo Code' },
    { key: 'name', label: 'Discount Name' },
    { key: 'discountType', label: 'Type' },
    { key: 'valueLabel', label: 'Value' },
    { key: 'isActive', label: 'Status', type: 'status' },
  ];

  protected readonly resource = createMasterResourceState<Discount>(this.endpoint, [
    {
      id: 1,
      code: 'BULK10',
      name: 'Bulk Order 10% Rebate',
      discountType: 'Percentage',
      valueLabel: '10%',
      isActive: true,
    },
    {
      id: 2,
      code: 'WELCOME500',
      name: 'First B2B Order Flat Off',
      discountType: 'Flat Amount',
      valueLabel: '₹500',
      isActive: false,
    },
  ]);

  protected onAddNew(): void {
    this.notification.showSuccess('Discount creation dialog will connect here.');
  }
}
