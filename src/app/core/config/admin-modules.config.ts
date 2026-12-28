export type AdminNavGroup =
  | 'Sales & Orders'
  | 'Catalog Management'
  | 'Tax & Pricing'
  | 'Partners & Access';

export interface AdminModuleConfig {
  id: string;
  title: string;
  route: string;
  icon: string;
  description: string;
  group: AdminNavGroup;
  badgeBg: string;
  badgeColor: string;
}

export const ADMIN_NAV_GROUPS: readonly AdminNavGroup[] = [
  'Sales & Orders',
  'Catalog Management',
  'Tax & Pricing',
  'Partners & Access',
];

export const ADMIN_MODULES: readonly AdminModuleConfig[] = [
  {
    id: 'orders',
    title: 'Orders',
    route: '/orders',
    icon: 'shopping_bag',
    description: 'Browse B2C orders, filter by status, and inspect items, taxes, and payments.',
    group: 'Sales & Orders',
    badgeBg: '#ffedd5',
    badgeColor: '#c2410c',
  },
  {
    id: 'primary-categories',
    title: 'Primary Category',
    route: '/primary-categories',
    icon: 'category',
    description: 'Organize top-level product catalog divisions and root categories.',
    group: 'Catalog Management',
    badgeBg: '#dbeafe',
    badgeColor: '#1d4ed8',
  },
  {
    id: 'subcategories',
    title: 'Subcategory',
    route: '/subcategories',
    icon: 'account_tree',
    description: 'Structure secondary catalog levels mapped to primary categories.',
    group: 'Catalog Management',
    badgeBg: '#e0e7ff',
    badgeColor: '#4338ca',
  },
  {
    id: 'product-categories',
    title: 'Product Category',
    route: '/product-categories',
    icon: 'category',
    description: 'Manage leaf-level product classifications and merchandising tags.',
    group: 'Catalog Management',
    badgeBg: '#cffafe',
    badgeColor: '#0e7490',
  },
  {
    id: 'products',
    title: 'Products',
    route: '/products',
    icon: 'inventory_2',
    description: 'Manage B2B catalog SKUs, pricing, media, auto-discounts, and policies.',
    group: 'Catalog Management',
    badgeBg: '#dbeafe',
    badgeColor: '#1e40af',
  },
  {
    id: 'tax-groups',
    title: 'Tax Group',
    route: '/tax-groups',
    icon: 'receipt_long',
    description: 'Define tax slabs and regional tax groupings for B2B billing.',
    group: 'Tax & Pricing',
    badgeBg: '#d1fae5',
    badgeColor: '#047857',
  },
  {
    id: 'tax-components',
    title: 'Tax Component',
    route: '/tax-components',
    icon: 'calculate',
    description: 'Configure CGST, SGST, IGST, and itemized tax rate rules.',
    group: 'Tax & Pricing',
    badgeBg: '#ccfbf1',
    badgeColor: '#0f766e',
  },
  {
    id: 'discounts',
    title: 'Discount',
    route: '/discounts',
    icon: 'local_offer',
    description: 'Create volume tiers, promotional rules, and contract discounts.',
    group: 'Tax & Pricing',
    badgeBg: '#fef3c7',
    badgeColor: '#b45309',
  },
  {
    id: 'suppliers',
    title: 'Supplier',
    route: '/suppliers',
    icon: 'local_shipping',
    description: 'Onboard vendors, manage GST/tax IDs, and track supplier contacts.',
    group: 'Partners & Access',
    badgeBg: '#ede9fe',
    badgeColor: '#6d28d9',
  },
  // {
  //   id: 'users',
  //   title: 'Users',
  //   route: '/users',
  //   icon: 'group',
  //   description: 'Administer portal accounts, role permissions, and user access.',
  //   group: 'Partners & Access',
  //   badgeBg: '#ffe4e6',
  //   badgeColor: '#be123c',
  // },
] as const;
