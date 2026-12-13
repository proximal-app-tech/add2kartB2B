import { Service } from '@angular/core';
import { Observable, map, throwError } from 'rxjs';
import { BaseCrudService } from '../../core/services/base-crud.service';
import {
  Product,
  ProductCreateRequest,
  ProductUpdateRequest,
  ProductVariant,
} from './product.model';

type ProductVariantPayload = Partial<ProductVariant> & {
  Variant?: string;
  Price?: number;
  StockValue?: number;
};

type ProductPayload = Partial<Product> & {
  Id?: number | string;
  productId?: number | string;
  productID?: number | string;
  ProductId?: number | string;
  ProductID?: number | string;
  supplierId?: number | string;
  SupplierId?: number | string;
  SupplierID?: number | string;
  ProductName?: string;
  Sku?: string;
  SKU?: string;
  GlobalIdentifier?: string;
  BrandName?: string;
  ProductCategoryId?: number | string;
  ShortDescription?: string;
  LongDescription?: string;
  KeyFeatures?: string[];
  Images?: string[];
  ProductVideos?: string[];
  VariantValue?: number;
  UnitOfMeasure?: string;
  Price?: number | null;
  StockValue?: number | null;
  IsMultipleVariant?: boolean;
  VariantList?: ProductVariantPayload[];
  taxGroupID?: number | string | null;
  TaxGroupId?: number | string | null;
  TaxGroupID?: number | string | null;
  AutoDiscountId?: number | string | null;
  IsReturnEligible?: boolean;
  ReturnConditions?: string[];
  IsExchangeEligible?: boolean;
  ExchangeConditions?: string[];
  IsActive?: boolean;
  IsDeleted?: boolean;
  CreatedAt?: string;
  UpdatedAt?: string;
};

@Service()
export class ProductService extends BaseCrudService<
  Product,
  ProductCreateRequest | ProductUpdateRequest
> {
  protected readonly endpoint = '/product';

  override getAll(): Observable<Product[]> {
    return super.getAll().pipe(map((items) => items.map((item) => this.normalizeProduct(item))));
  }

  override getById(id: number | string): Observable<Product> {
    if (id === '' || id === null || id === undefined) {
      return throwError(() => new Error('Product ID is missing.'));
    }

    return super.getById(id).pipe(
      map((raw) => {
        const record = Array.isArray(raw) ? raw[0] : raw;
        if (!record || typeof record !== 'object') {
          throw new Error('Product record not found.');
        }
        return this.normalizeProduct(record as ProductPayload);
      }),
    );
  }

  private normalizeProduct(item: ProductPayload): Product {
    const resolvedId =
      item.id ??
      item.productId ??
      item.productID ??
      item.ProductId ??
      item.ProductID ??
      item.Id ??
      '';

    const supplierObj = item.supplier ?? null;
    const categoryObj = item.productCategory ?? null;
    const taxGroupObj = item.taxGroup ?? null;
    const discountObj = item.autoDiscount ?? null;

    const resolvedSupplierId =
      item.supplierID ??
      item.supplierId ??
      item.SupplierID ??
      item.SupplierId ??
      supplierObj?.id ??
      supplierObj?.supplierID ??
      '';

    const resolvedCategoryId =
      item.productCategoryId ?? item.ProductCategoryId ?? categoryObj?.id ?? '';

    const resolvedTaxGroupId =
      item.taxGroupId ??
      item.taxGroupID ??
      item.TaxGroupId ??
      item.TaxGroupID ??
      taxGroupObj?.id ??
      taxGroupObj?.taxGroupId ??
      null;

    const resolvedDiscountId =
      item.autoDiscountId ?? item.AutoDiscountId ?? discountObj?.id ?? null;

    const isMultipleVariant = this.normalizeBoolean(
      item.isMultipleVariant ?? item.IsMultipleVariant,
      false,
    );
    const variantList = this.normalizeVariantList(item.variantList ?? item.VariantList);
    const rawPrice = item.price ?? item.Price;
    const rawStockValue = item.stockValue ?? item.StockValue;

    return {
      id: resolvedId,
      supplierID: resolvedSupplierId,
      productName: item.productName ?? item.ProductName ?? '',
      sku: item.sku ?? item.Sku ?? item.SKU ?? '',
      globalIdentifier: item.globalIdentifier ?? item.GlobalIdentifier ?? '',
      brandName: item.brandName ?? item.BrandName ?? '',
      productCategoryId: resolvedCategoryId,
      shortDescription: item.shortDescription ?? item.ShortDescription ?? '',
      longDescription: item.longDescription ?? item.LongDescription ?? '',
      keyFeatures: this.normalizeStringList(item.keyFeatures ?? item.KeyFeatures),
      images: this.normalizeStringList(item.images ?? item.Images),
      productVideos: this.normalizeStringList(item.productVideos ?? item.ProductVideos),
      variantValue: Number(item.variantValue ?? item.VariantValue ?? 0),
      unitOfMeasure: item.unitOfMeasure ?? item.UnitOfMeasure ?? 'Nos',
      price:
        rawPrice === null || rawPrice === undefined
          ? isMultipleVariant
            ? null
            : 0
          : Number(rawPrice),
      stockValue:
        rawStockValue === null || rawStockValue === undefined
          ? null
          : Math.trunc(Number(rawStockValue)),
      isMultipleVariant,
      variantList,
      taxGroupId:
        resolvedTaxGroupId === '' || resolvedTaxGroupId === undefined ? null : resolvedTaxGroupId,
      autoDiscountId:
        resolvedDiscountId === '' || resolvedDiscountId === undefined ? null : resolvedDiscountId,
      isReturnEligible: Boolean(item.isReturnEligible ?? item.IsReturnEligible ?? false),
      returnConditions: this.normalizeStringList(item.returnConditions ?? item.ReturnConditions),
      isExchangeEligible: Boolean(item.isExchangeEligible ?? item.IsExchangeEligible ?? false),
      exchangeConditions: this.normalizeStringList(
        item.exchangeConditions ?? item.ExchangeConditions,
      ),
      isActive: this.normalizeBoolean(item.isActive ?? item.IsActive, true),
      isDeleted: item.isDeleted ?? item.IsDeleted,
      createdAt: item.createdAt ?? item.CreatedAt,
      updatedAt: item.updatedAt ?? item.UpdatedAt,
      supplierName:
        item.supplierName ??
        supplierObj?.companyName ??
        supplierObj?.supplierName ??
        supplierObj?.name,
      productCategoryName: item.productCategoryName ?? categoryObj?.name,
      taxGroupName:
        item.taxGroupName ?? (taxGroupObj ? taxGroupObj.taxName || taxGroupObj.taxCode : undefined),
      autoDiscountName: item.autoDiscountName ?? discountObj?.discountName,
      supplier: supplierObj,
      productCategory: categoryObj,
      taxGroup: taxGroupObj,
      autoDiscount: discountObj,
    };
  }

  private normalizeStringList(values: unknown): string[] {
    if (!Array.isArray(values)) {
      return [];
    }
    return values.map((v) => String(v ?? '').trim()).filter((v) => v.length > 0);
  }

  private normalizeVariantList(values: unknown): ProductVariant[] {
    if (!Array.isArray(values)) {
      return [];
    }
    return values
      .filter((entry): entry is ProductVariantPayload => Boolean(entry) && typeof entry === 'object')
      .map((entry) => ({
        variant: String(entry.variant ?? entry.Variant ?? '').trim(),
        price: Number(entry.price ?? entry.Price ?? 0),
        stockValue: Math.trunc(Number(entry.stockValue ?? entry.StockValue ?? 0)),
      }))
      .filter((entry) => entry.variant.length > 0);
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
}
