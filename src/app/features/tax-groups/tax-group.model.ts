export interface TaxGroup {
  id: number | string;
  taxCode: string;
  taxName: string;
  isActive: boolean;
}

export interface TaxGroupRequest {
  taxCode: string;
  taxName: string;
  isActive: boolean;
}
