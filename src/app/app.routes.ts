import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/login/login').then((m) => m.LoginComponent),
    title: 'Sign In | Add2Kart B2B Admin',
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./layout/admin-layout/admin-layout').then((m) => m.AdminLayoutComponent),
    children: [
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full',
      },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/dashboard/dashboard').then((m) => m.DashboardComponent),
        title: 'Dashboard | Add2Kart B2B Admin',
      },
      {
        path: 'orders',
        loadComponent: () =>
          import('./features/orders/orders').then((m) => m.OrdersComponent),
        title: 'Orders | Add2Kart B2B Admin',
      },
      {
        path: 'orders/:id',
        loadComponent: () =>
          import('./features/orders/order-detail/order-detail').then(
            (m) => m.OrderDetailComponent,
          ),
        title: 'Order Details | Add2Kart B2B Admin',
      },
      {
        path: 'primary-categories',
        loadComponent: () =>
          import('./features/primary-categories/primary-category').then(
            (m) => m.PrimaryCategoryComponent,
          ),
        title: 'Primary Categories | Add2Kart B2B Admin',
      },
      {
        path: 'subcategories',
        loadComponent: () =>
          import('./features/subcategories/subcategory').then((m) => m.SubcategoryComponent),
        title: 'Subcategories | Add2Kart B2B Admin',
      },
      {
        path: 'product-categories',
        loadComponent: () =>
          import('./features/product-categories/product-category').then(
            (m) => m.ProductCategoryComponent,
          ),
        title: 'Product Categories | Add2Kart B2B Admin',
      },
      {
        path: 'products',
        loadComponent: () =>
          import('./features/products/product').then((m) => m.ProductComponent),
        title: 'Products | Add2Kart B2B Admin',
      },
      {
        path: 'tax-groups',
        loadComponent: () =>
          import('./features/tax-groups/tax-group').then((m) => m.TaxGroupComponent),
        title: 'Tax Groups | Add2Kart B2B Admin',
      },
      {
        path: 'tax-components',
        loadComponent: () =>
          import('./features/tax-components/tax-component').then(
            (m) => m.TaxComponentComponent,
          ),
        title: 'Tax Components | Add2Kart B2B Admin',
      },
      {
        path: 'suppliers',
        loadComponent: () =>
          import('./features/suppliers/supplier').then((m) => m.SupplierComponent),
        title: 'Suppliers | Add2Kart B2B Admin',
      },
      {
        path: 'discounts',
        loadComponent: () =>
          import('./features/discounts/discount').then((m) => m.DiscountComponent),
        title: 'Discounts | Add2Kart B2B Admin',
      },
      {
        path: 'users',
        loadComponent: () =>
          import('./features/users/users').then((m) => m.UsersComponent),
        title: 'Users | Add2Kart B2B Admin',
      },
    ],
  },
  {
    path: '**',
    redirectTo: 'dashboard',
  },
];
