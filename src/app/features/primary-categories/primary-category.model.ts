export interface PrimaryCategory {
  id: number | string;
  name: string;
  slug: string;
  description: string;
  isActive: boolean;
}

export interface PrimaryCategoryRequest {
  name: string;
  slug: string;
  description: string;
  isActive: boolean;
}
