import { Service } from '@angular/core';
import { Observable, map, throwError } from 'rxjs';
import { BaseEntityService } from '../../core/services/base-crud.service';
import { Supplier, SupplierRequest } from './supplier.model';

type SupplierPayload = Partial<Supplier> & {
  Id?: number | string;
  supplierId?: number | string;
  supplierID?: number | string;
  SupplierId?: number | string;
  SupplierID?: number | string;
  SupplierLegalName?: string;
  TradingName?: string;
  CorporateAddress?: string;
  CorporateCity?: string;
  CorporateState?: string;
  CorporateZipCode?: string;
  CorporateCountry?: string;
  WarehouseAddress?: string;
  AccountManager?: string;
  EscalationContact?: string;
  AccountingPayableContact?: string;
  IsFSSAICertification?: boolean;
  FssaiCertificationNumber?: string;
  FSSAICertificationNumber?: string;
  CountryOfOrigin?: string;
  TaxIdentificationNumber?: string;
  BankAccountNumber?: string;
  BankAccountName?: string;
  BankName?: string;
  IfscCode?: string;
  IFSCCode?: string;
  SwiftCode?: string;
  SWIFTCode?: string;
  ProductIds?: (number | string)[];
  Products?: unknown[];
  IsActive?: boolean;
};

@Service()
export class SupplierService extends BaseEntityService<Supplier, SupplierRequest> {
  protected readonly endpoint = '/suppliers';

  override getAll(): Observable<Supplier[]> {
    return super.getAll().pipe(
      map((items) => {
        const list = Array.isArray(items) ? items : [];
        return list.map((item) => this.normalizeSupplier(item));
      }),
    );
  }

  override getById(id: number | string): Observable<Supplier> {
    if (id === '' || id === null || id === undefined) {
      return throwError(() => new Error('Supplier ID is missing.'));
    }

    return super.getById(id).pipe(
      map((raw) => {
        const record = Array.isArray(raw) ? raw[0] : raw;
        if (!record || typeof record !== 'object') {
          throw new Error('Supplier record not found.');
        }
        return this.normalizeSupplier(record as SupplierPayload);
      }),
    );
  }

  private normalizeSupplier(item: SupplierPayload): Supplier {
    const resolvedId =
      item.id ??
      item.supplierId ??
      item.supplierID ??
      item.SupplierId ??
      item.SupplierID ??
      item.Id ??
      '';

    const products = item.products ?? (item.Products as Supplier['products']) ?? undefined;
    const rawProductIds = item.productIds ?? item.ProductIds;
    const productIds = this.normalizeProductIds(rawProductIds, products);

    return {
      id: resolvedId,
      supplierLegalName: item.supplierLegalName ?? item.SupplierLegalName ?? '',
      tradingName: item.tradingName ?? item.TradingName ?? '',
      corporateAddress: item.corporateAddress ?? item.CorporateAddress ?? '',
      corporateCity: item.corporateCity ?? item.CorporateCity ?? '',
      corporateState: item.corporateState ?? item.CorporateState ?? '',
      corporateZipCode: item.corporateZipCode ?? item.CorporateZipCode ?? '',
      corporateCountry: item.corporateCountry ?? item.CorporateCountry ?? '',
      warehouseAddress: item.warehouseAddress ?? item.WarehouseAddress ?? '',
      accountManager: item.accountManager ?? item.AccountManager ?? '',
      escalationContact: item.escalationContact ?? item.EscalationContact ?? '',
      accountingPayableContact:
        item.accountingPayableContact ?? item.AccountingPayableContact ?? '',
      isFSSAICertification: Boolean(
        item.isFSSAICertification ?? item.IsFSSAICertification ?? false,
      ),
      fssaiCertificationNumber:
        item.fssaiCertificationNumber ??
        item.FssaiCertificationNumber ??
        item.FSSAICertificationNumber ??
        '',
      countryOfOrigin: item.countryOfOrigin ?? item.CountryOfOrigin ?? '',
      taxIdentificationNumber:
        item.taxIdentificationNumber ?? item.TaxIdentificationNumber ?? '',
      bankAccountNumber: item.bankAccountNumber ?? item.BankAccountNumber ?? '',
      bankAccountName: item.bankAccountName ?? item.BankAccountName ?? '',
      bankName: item.bankName ?? item.BankName ?? '',
      ifscCode: item.ifscCode ?? item.IfscCode ?? item.IFSCCode ?? '',
      swiftCode: item.swiftCode ?? item.SwiftCode ?? item.SWIFTCode ?? '',
      productIds,
      products,
      isActive: item.isActive ?? item.IsActive,
    };
  }

  private normalizeProductIds(
    rawIds: (number | string)[] | undefined,
    products: Supplier['products'],
  ): number[] {
    if (Array.isArray(rawIds) && rawIds.length > 0) {
      return rawIds
        .map((value) => Number(value))
        .filter((num) => Number.isInteger(num) && num > 0);
    }

    if (Array.isArray(products) && products.length > 0) {
      return products
        .map((product) => Number((product as { id?: number | string }).id ?? 0))
        .filter((num) => Number.isInteger(num) && num > 0);
    }

    return [];
  }
}
