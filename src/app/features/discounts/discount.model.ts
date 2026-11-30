export enum DiscountType {
  Percentage = 1,
  Flat = 2,
}

export interface Discount {
  id: number | string;
  discountName: string;
  discountType: DiscountType;
  discountValue: number;
  startDate: string;
  endDate: string;
  autoDiscountProducts: number[];
  isActive: boolean;
}

export interface DiscountRequest {
  discountName: string;
  discountType: DiscountType;
  discountValue: number;
  startDate: string;
  endDate: string;
  autoDiscountProducts: number[];
  isActive: boolean;
}
