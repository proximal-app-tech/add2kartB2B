import { Service } from '@angular/core';
import { Observable, map } from 'rxjs';
import { BaseCrudService } from '../../core/services/base-crud.service';
import { TaxGroup, TaxGroupRequest } from './tax-group.model';

type TaxGroupPayload = Partial<TaxGroup> & {
  Id?: number | string;
  taxGroupId?: number | string;
  taxGroupID?: number | string;
  TaxGroupId?: number | string;
  TaxCode?: string;
  TaxName?: string;
  IsActive?: boolean;
};

@Service()
export class TaxGroupService extends BaseCrudService<TaxGroup, TaxGroupRequest> {
  protected readonly endpoint = '/taxGroup';

  override getAll(): Observable<TaxGroup[]> {
    return super.getAll().pipe(map((items) => items.map((item) => this.normalizeTaxGroup(item))));
  }

  override getById(id: number | string): Observable<TaxGroup> {
    return super.getById(id).pipe(
      map((raw) => {
        const record = Array.isArray(raw) ? raw[0] : raw;
        return this.normalizeTaxGroup(record as TaxGroupPayload);
      }),
    );
  }

  private normalizeTaxGroup(item: TaxGroupPayload): TaxGroup {
    const resolvedId =
      item.id ?? item.taxGroupId ?? item.taxGroupID ?? item.TaxGroupId ?? item.Id ?? '';

    return {
      id: resolvedId,
      taxCode: item.taxCode ?? item.TaxCode ?? '',
      taxName: item.taxName ?? item.TaxName ?? '',
      isActive: item.isActive ?? item.IsActive ?? true,
    };
  }
}
