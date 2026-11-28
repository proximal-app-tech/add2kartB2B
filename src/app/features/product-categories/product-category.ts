import { Component, inject } from '@angular/core';
import { NotificationService } from '../../core/services/notification.service';
import { MasterTableComponent, TableColumn } from '../../shared/components/master-table/master-table';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header';
import { createMasterResourceState } from '../../shared/utils/master-resource';

export interface ProductCategory {
  id: number;
  code: string;
  name: string;
  subcategoryName: string;
  hsnCode: string;
  isActive: boolean;
}

@Component({
  selector: 'app-product-category',
  imports: [PageHeaderComponent, MasterTableComponent],
  template: `
    <app-page-header
      title="Product Categories"
      subtitle="Manage leaf-level product classifications and HSN mappings."
      actionLabel="Add Product Category"
      (actionClick)="onAddNew()"
    />

    <app-master-table
      [columns]="columns"
      [rows]="resource.rows()"
      [loading]="resource.isLoading()"
      searchPlaceholder="Filter product categories..."
      (refreshClick)="resource.refresh()"
    />
  `,
})
export class ProductCategoryComponent {
  private readonly notification = inject(NotificationService);

  protected readonly endpoint = '/product-categories';
  protected readonly columns: readonly TableColumn<ProductCategory>[] = [
    { key: 'code', label: 'Code' },
    { key: 'name', label: 'Product Category' },
    { key: 'subcategoryName', label: 'Subcategory' },
    { key: 'hsnCode', label: 'HSN Code' },
    { key: 'isActive', label: 'Status', type: 'status' },
  ];

  protected readonly resource = createMasterResourceState<ProductCategory>(this.endpoint, [
    {
      id: 1,
      code: 'PRD-CHG',
      name: 'Fast Chargers & Cables',
      subcategoryName: 'Mobile Accessories',
      hsnCode: '85044090',
      isActive: true,
    },
    {
      id: 2,
      code: 'PRD-TEA',
      name: 'Packaged Tea & Coffee',
      subcategoryName: 'Beverages & Mixes',
      hsnCode: '09023020',
      isActive: true,
    },
  ]);

  protected onAddNew(): void {
    this.notification.showSuccess('Product Category creation dialog will connect here.');
  }
}
