import { Service } from '@angular/core';
import { Observable, map, throwError } from 'rxjs';
import { BaseCrudService } from '../../core/services/base-crud.service';
import { Supplier, SupplierRequest } from './supplier.model';

type SupplierPayload = Partial<Supplier> & {
  Id?: number | string;
  supplierId?: number | string;
  supplierID?: number | string;
  SupplierId?: number | string;
  SupplierID?: number | string;
  supplierName?: string;
  SupplierName?: string;
  name?: string;
  Name?: string;
  CompanyName?: string;
  Code?: string;
  supplierCode?: string;
  ContactEmail?: string;
  email?: string;
  GstNumber?: string;
  IsActive?: boolean;
};

@Service()
export class SupplierService extends BaseCrudService<Supplier, SupplierRequest> {
  protected readonly endpoint = '/supplier';

  override getAll(): Observable<Supplier[]> {
    return super.getAll().pipe(map((items) => items.map((item) => this.normalizeSupplier(item))));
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

    return {
      id: resolvedId,
      code: item.code ?? item.Code ?? item.supplierCode ?? '',
      companyName:
        item.companyName ??
        item.CompanyName ??
        item.supplierName ??
        item.SupplierName ??
        item.name ??
        item.Name ??
        '',
      contactEmail: item.contactEmail ?? item.ContactEmail ?? item.email ?? '',
      gstNumber: item.gstNumber ?? item.GstNumber ?? '',
      isActive: item.isActive ?? item.IsActive ?? true,
    };
  }
}
