import { Product } from '../products/product.model';

export interface SupplierRequest {
  supplierLegalName: string;
  tradingName: string;
  corporateAddress: string;
  corporateCity: string;
  corporateState: string;
  corporateZipCode: string;
  corporateCountry: string;
  warehouseAddress: string;
  accountManager: string;
  escalationContact: string;
  accountingPayableContact: string;
  isFSSAICertification: boolean;
  fssaiCertificationNumber: string;
  countryOfOrigin: string;
  taxIdentificationNumber: string;
  bankAccountNumber: string;
  bankAccountName: string;
  bankName: string;
  ifscCode: string;
  swiftCode: string;
  productIds: number[];
}

export interface Supplier extends SupplierRequest {
  id: number | string;
  products?: Product[];
  isActive?: boolean;
}
