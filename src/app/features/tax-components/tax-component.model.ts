export interface TaxComponent {
  id: number | string;
  taxGroupId: number | string;
  taxGroupName?: string;
  componentCode: string;
  componentName: string;
  ratePercent: number;
  sortOrder: number;
}

export interface TaxComponentRequest {
  taxGroupId: number | string;
  componentCode: string;
  componentName: string;
  ratePercent: number;
  sortOrder: number;
}
