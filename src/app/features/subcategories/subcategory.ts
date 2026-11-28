import { Component, inject } from '@angular/core';
import { NotificationService } from '../../core/services/notification.service';
import { MasterTableComponent, TableColumn } from '../../shared/components/master-table/master-table';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header';
import { createMasterResourceState } from '../../shared/utils/master-resource';

export interface Subcategory {
  id: number;
  code: string;
  name: string;
  primaryCategoryName: string;
  isActive: boolean;
}

@Component({
  selector: 'app-subcategory',
  imports: [PageHeaderComponent, MasterTableComponent],
  template: `
    <app-page-header
      title="Subcategories"
      subtitle="Configure secondary catalog tiers mapped to primary categories."
      actionLabel="Add Subcategory"
      (actionClick)="onAddNew()"
    />

    <app-master-table
      [columns]="columns"
      [rows]="resource.rows()"
      [loading]="resource.isLoading()"
      searchPlaceholder="Filter subcategories..."
      (refreshClick)="resource.refresh()"
    />
  `,
})
export class SubcategoryComponent {
  private readonly notification = inject(NotificationService);

  protected readonly endpoint = '/subcategories';
  protected readonly columns: readonly TableColumn<Subcategory>[] = [
    { key: 'code', label: 'Code' },
    { key: 'name', label: 'Subcategory Name' },
    { key: 'primaryCategoryName', label: 'Primary Category' },
    { key: 'isActive', label: 'Status', type: 'status' },
  ];

  protected readonly resource = createMasterResourceState<Subcategory>(this.endpoint, [
    {
      id: 1,
      code: 'SUB-MOB',
      name: 'Mobile Accessories',
      primaryCategoryName: 'Electronics & Appliances',
      isActive: true,
    },
    {
      id: 2,
      code: 'SUB-BEV',
      name: 'Beverages & Mixes',
      primaryCategoryName: 'FMCG & Staples',
      isActive: true,
    },
  ]);

  protected onAddNew(): void {
    this.notification.showSuccess('Subcategory creation dialog will connect here.');
  }
}
