import { Service } from '@angular/core';
import { Observable, map, throwError } from 'rxjs';
import { BaseCrudService } from '../../core/services/base-crud.service';
import { Discount, DiscountRequest, DiscountType } from './discount.model';

type DiscountPayload = Partial<Discount> & {
  Id?: number | string;
  discountId?: number | string;
  discountID?: number | string;
  DiscountId?: number | string;
  DiscountName?: string;
  DiscountType?: DiscountType | string;
  DiscountValue?: number;
  StartDate?: string;
  EndDate?: string;
  AutoDiscountProducts?: (number | string)[];
  IsActive?: boolean;
};

@Service()
export class DiscountService extends BaseCrudService<Discount, DiscountRequest> {
  protected readonly endpoint = '/discount';

  override getAll(): Observable<Discount[]> {
    return super.getAll().pipe(map((items) => items.map((item) => this.normalizeDiscount(item))));
  }

  override getById(id: number | string): Observable<Discount> {
    if (id === '' || id === null || id === undefined) {
      return throwError(() => new Error('Discount ID is missing.'));
    }

    return super.getById(id).pipe(
      map((raw) => {
        const record = Array.isArray(raw) ? raw[0] : raw;
        if (!record || typeof record !== 'object') {
          throw new Error('Discount record not found.');
        }
        return this.normalizeDiscount(record as DiscountPayload);
      }),
    );
  }

  private normalizeDiscount(item: DiscountPayload): Discount {
    const resolvedId =
      item.id ?? item.discountId ?? item.discountID ?? item.DiscountId ?? item.Id ?? '';

    const rawType = item.discountType ?? item.DiscountType ?? DiscountType.Percentage;
    const normalizedType = this.normalizeDiscountType(rawType);

    const rawProducts = item.autoDiscountProducts ?? item.AutoDiscountProducts ?? [];
    const normalizedProducts = Array.isArray(rawProducts)
      ? rawProducts
          .map((value) => {
            if (value !== null && typeof value === 'object') {
              const record = value as Record<string, unknown>;
              return Number(record['id'] ?? record['productId'] ?? record['ProductId'] ?? 0);
            }
            return Number(value);
          })
          .filter((num) => Number.isInteger(num) && num > 0)
      : [];

    return {
      id: resolvedId,
      discountName: item.discountName ?? item.DiscountName ?? '',
      discountType: normalizedType,
      discountValue: Number(item.discountValue ?? item.DiscountValue ?? 0),
      startDate: item.startDate ?? item.StartDate ?? '',
      endDate: item.endDate ?? item.EndDate ?? '',
      autoDiscountProducts: normalizedProducts,
      isActive: this.normalizeBoolean(item.isActive ?? item.IsActive, true),
    };
  }

  private normalizeBoolean(value: unknown, fallback: boolean): boolean {
    if (typeof value === 'boolean') {
      return value;
    }
    if (typeof value === 'number') {
      return value !== 0;
    }
    if (typeof value === 'string') {
      const normalized = value.trim().toLowerCase();
      if (normalized === 'false' || normalized === '0') {
        return false;
      }
      if (normalized === 'true' || normalized === '1') {
        return true;
      }
    }
    return fallback;
  }

  private normalizeDiscountType(value: DiscountType | string): DiscountType {
    if (value === DiscountType.Flat || String(value).toLowerCase() === 'flat' || String(value) === '2') {
      return DiscountType.Flat;
    }
    return DiscountType.Percentage;
  }
}
