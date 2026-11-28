export interface Subcategory {
  id: number | string;
  primaryCategoryId: number | string;
  primaryCategoryName?: string;
  name: string;
  slug: string;
  description: string;
  isActive: boolean;
}

export interface SubcategoryRequest {
  primaryCategoryId: number | string;
  name: string;
  slug: string;
  description: string;
  isActive: boolean;
}
