export interface Supplier {
  id: number | string;
  code: string;
  companyName: string;
  contactEmail: string;
  gstNumber: string;
  isActive: boolean;
}

export interface SupplierRequest {
  code: string;
  companyName: string;
  contactEmail: string;
  gstNumber: string;
  isActive: boolean;
}
