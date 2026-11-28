import { Component, inject } from '@angular/core';
import { NotificationService } from '../../core/services/notification.service';
import { MasterTableComponent, TableColumn } from '../../shared/components/master-table/master-table';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header';
import { createMasterResourceState } from '../../shared/utils/master-resource';

export interface Supplier {
  id: number;
  code: string;
  companyName: string;
  contactEmail: string;
  gstNumber: string;
  isActive: boolean;
}

@Component({
  selector: 'app-supplier',
  imports: [PageHeaderComponent, MasterTableComponent],
  template: `
    <app-page-header
      title="Suppliers"
      subtitle="Manage B2B vendor profiles, tax registrations, and primary contacts."
      actionLabel="Add Supplier"
      (actionClick)="onAddNew()"
    />

    <app-master-table
      [columns]="columns"
      [rows]="resource.rows()"
      [loading]="resource.isLoading()"
      searchPlaceholder="Filter suppliers..."
      (refreshClick)="resource.refresh()"
    />
  `,
})
export class SupplierComponent {
  private readonly notification = inject(NotificationService);

  protected readonly endpoint = '/suppliers';
  protected readonly columns: readonly TableColumn<Supplier>[] = [
    { key: 'code', label: 'Vendor Code' },
    { key: 'companyName', label: 'Company Name' },
    { key: 'contactEmail', label: 'Contact Email' },
    { key: 'gstNumber', label: 'GST / Tax ID' },
    { key: 'isActive', label: 'Status', type: 'status' },
  ];

  protected readonly resource = createMasterResourceState<Supplier>(this.endpoint, [
    {
      id: 1,
      code: 'SUP-001',
      companyName: 'Apex Wholesale Distributors',
      contactEmail: 'orders@apexwholesale.example',
      gstNumber: '27AABCA1234F1Z5',
      isActive: true,
    },
    {
      id: 2,
      code: 'SUP-002',
      companyName: 'Metro Trade Logistics',
      contactEmail: 'supply@metrotrade.example',
      gstNumber: '29AABCM5678K1Z2',
      isActive: true,
    },
  ]);

  protected onAddNew(): void {
    this.notification.showSuccess('Supplier creation dialog will connect here.');
  }
}
