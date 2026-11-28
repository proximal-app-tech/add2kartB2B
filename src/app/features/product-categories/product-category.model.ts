export interface ProductCategory {
  id: number | string;
  subcategoryId: number | string;
  subcategoryName?: string;
  primaryCategoryId?: number | string;
  primaryCategoryName?: string;
  name: string;
  slug: string;
  description: string;
  isActive: boolean;
}

export interface ProductCategoryRequest {
  subcategoryId: number | string;
  name: string;
  slug: string;
  description: string;
  isActive: boolean;
}
