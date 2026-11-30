import { Service } from '@angular/core';
import { Observable, map, throwError } from 'rxjs';
import { BaseCrudService } from '../../core/services/base-crud.service';
import { TaxComponent, TaxComponentRequest } from './tax-component.model';

type TaxComponentPayload = Partial<TaxComponent> & {
  Id?: number | string;
  taxComponentId?: number | string;
  taxComponentID?: number | string;
  TaxComponentId?: number | string;
  componentId?: number | string;
  ComponentId?: number | string;
  TaxGroupId?: number | string;
  taxGroupID?: number | string;
  TaxGroupName?: string;
  ComponentCode?: string;
  ComponentName?: string;
  RatePercent?: number;
  rate?: number;
  Rate?: number;
  taxRate?: number;
  TaxRate?: number;
  SortOrder?: number;
  order?: number;
  Order?: number;
  displayOrder?: number;
  DisplayOrder?: number;
};

@Service()
export class TaxComponentService extends BaseCrudService<TaxComponent, TaxComponentRequest> {
  protected readonly endpoint = '/taxComponent';

  override getAll(): Observable<TaxComponent[]> {
    return super
      .getAll()
      .pipe(map((items) => items.map((item) => this.normalizeTaxComponent(item))));
  }

  override getById(id: number | string): Observable<TaxComponent> {
    if (id === '' || id === null || id === undefined) {
      return throwError(() => new Error('Tax component ID is missing.'));
    }

    return super.getById(id).pipe(
      map((raw) => {
        const record = Array.isArray(raw) ? raw[0] : raw;
        if (!record || typeof record !== 'object') {
          throw new Error('Tax component record not found.');
        }
        return this.normalizeTaxComponent(record as TaxComponentPayload);
      }),
    );
  }

  private normalizeTaxComponent(item: TaxComponentPayload): TaxComponent {
    const resolvedId =
      item.id ??
      item.taxComponentId ??
      item.taxComponentID ??
      item.TaxComponentId ??
      item.componentId ??
      item.ComponentId ??
      item.Id ??
      '';

    return {
      id: resolvedId,
      taxGroupId: item.taxGroupId ?? item.taxGroupID ?? item.TaxGroupId ?? '',
      taxGroupName: item.taxGroupName ?? item.TaxGroupName,
      componentCode: item.componentCode ?? item.ComponentCode ?? '',
      componentName: item.componentName ?? item.ComponentName ?? '',
      ratePercent:
        item.ratePercent ??
        item.RatePercent ??
        item.rate ??
        item.Rate ??
        item.taxRate ??
        item.TaxRate ??
        0,
      sortOrder:
        item.sortOrder ??
        item.SortOrder ??
        item.order ??
        item.Order ??
        item.displayOrder ??
        item.DisplayOrder ??
        1,
    };
  }
}
