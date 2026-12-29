export interface ProductVariant {
  variant: string;
  price: number;
  stockValue: number;
  Weight_in_kg: number | null;
}

export interface Product {
  id: number | string;
  supplierID: number | string;
  productName: string;
  sku: string;
  globalIdentifier: string;
  brandName: string;
  productCategoryId: number | string;
  shortDescription: string;
  longDescription: string;
  keyFeatures: string[];
  images: string[];
  productVideos: string[];
  variantValue: number;
  unitOfMeasure: string;
  price: number | null;
  stockValue?: number | null;
  Weight_in_kg?: number | null;
  isMultipleVariant?: boolean;
  variantList?: ProductVariant[];
  taxGroupId?: number | string | null;
  autoDiscountId: number | string | null;
  isReturnEligible: boolean;
  returnConditions: string[];
  isExchangeEligible: boolean;
  exchangeConditions: string[];
  isActive: boolean;
  isDeleted?: boolean;
  createdAt?: string;
  updatedAt?: string;
  supplierName?: string;
  productCategoryName?: string;
  taxGroupName?: string;
  autoDiscountName?: string;
  supplier?: {
    id?: number | string;
    supplierID?: number | string;
    companyName?: string;
    supplierName?: string;
    name?: string;
  } | null;
  productCategory?: {
    id?: number | string;
    name?: string;
  } | null;
  taxGroup?: {
    id?: number | string;
    taxGroupId?: number | string;
    taxCode?: string;
    taxName?: string;
  } | null;
  autoDiscount?: {
    id?: number | string;
    discountName?: string;
  } | null;
}

export interface ProductCreateRequest {
  supplierID: number | string;
  productName: string;
  sku: string;
  globalIdentifier: string;
  brandName: string;
  productCategoryId: number | string;
  shortDescription: string;
  longDescription: string;
  keyFeatures: string[];
  images: string[];
  productVideos: string[];
  variantValue: number;
  unitOfMeasure: string;
  price: number | null;
  stockValue: number | null;
  Weight_in_kg: number | null;
  isMultipleVariant: boolean;
  variantList: ProductVariant[];
  taxGroupId: number | string | null;
  autoDiscountId: number | string | null;
  isReturnEligible: boolean;
  returnConditions: string[];
  isExchangeEligible: boolean;
  exchangeConditions: string[];
}

export interface ProductUpdateRequest extends ProductCreateRequest {
  isActive: boolean;
  isDeleted?: boolean;
  createdAt?: string;
  updatedAt?: string;
}
