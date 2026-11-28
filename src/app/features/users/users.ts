import { Component, inject } from '@angular/core';
import { NotificationService } from '../../core/services/notification.service';
import { MasterTableComponent, TableColumn } from '../../shared/components/master-table/master-table';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header';
import { createMasterResourceState } from '../../shared/utils/master-resource';

export interface AdminUser {
  id: number;
  fullName: string;
  email: string;
  role: string;
  isActive: boolean;
}

@Component({
  selector: 'app-users',
  imports: [PageHeaderComponent, MasterTableComponent],
  template: `
    <app-page-header
      title="Users"
      subtitle="Administer portal user accounts, assigned roles, and account status."
      actionLabel="Add User"
      (actionClick)="onAddNew()"
    />

    <app-master-table
      [columns]="columns"
      [rows]="resource.rows()"
      [loading]="resource.isLoading()"
      searchPlaceholder="Filter users..."
      (refreshClick)="resource.refresh()"
    />
  `,
})
export class UsersComponent {
  private readonly notification = inject(NotificationService);

  protected readonly endpoint = '/users';
  protected readonly columns: readonly TableColumn<AdminUser>[] = [
    { key: 'fullName', label: 'Full Name' },
    { key: 'email', label: 'Email' },
    { key: 'role', label: 'Role' },
    { key: 'isActive', label: 'Status', type: 'status' },
  ];

  protected readonly resource = createMasterResourceState<AdminUser>(this.endpoint, [
    {
      id: 1,
      fullName: 'Portal Administrator',
      email: 'sannila1527@gmail.com',
      role: 'SuperAdmin',
      isActive: true,
    },
    {
      id: 2,
      fullName: 'Catalog Operations',
      email: 'catalog.ops@add2kart.example',
      role: 'CatalogManager',
      isActive: true,
    },
  ]);

  protected onAddNew(): void {
    this.notification.showSuccess('User creation dialog will connect here.');
  }
}
