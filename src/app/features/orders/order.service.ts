import { HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable, map, throwError } from 'rxjs';
import { ApiService } from '../../core/services/api.service';
import {
  Order,
  OrderItem,
  OrderPaymentDetail,
  OrderQueryParams,
  PagedOrdersResult,
} from './order.model';

type UnknownRecord = Record<string, unknown>;

@Service()
export class OrderService {
  private readonly api = inject(ApiService);
  private readonly endpoint = '/b2c/orders';

  getOrders(query: OrderQueryParams = {}): Observable<PagedOrdersResult> {
    const pageNumber = Math.max(1, Math.trunc(query.pageNumber ?? 1));
    const pageSize = Math.min(100, Math.max(1, Math.trunc(query.pageSize ?? 20)));
    const trimmedStatus = query.status?.trim();

    let params = new HttpParams()
      .set('pageNumber', String(pageNumber))
      .set('pageSize', String(pageSize));

    if (trimmedStatus && trimmedStatus.toUpperCase() !== 'ALL') {
      params = params.set('status', trimmedStatus);
    }

    return this.api
      .get<unknown>(this.endpoint, { params })
      .pipe(map((raw) => this.normalizePagedOrders(raw, pageNumber, pageSize)));
  }

  getById(id: number | string): Observable<Order> {
    const normalizedId = String(id ?? '').trim();
    if (!normalizedId) {
      return throwError(() => new Error('Order ID is missing.'));
    }

    return this.api.get<unknown>(`${this.endpoint}/${encodeURIComponent(normalizedId)}`).pipe(
      map((raw) => {
        const unwrapped = this.unwrapEnvelope(raw);
        if (!this.isRecord(unwrapped)) {
          throw new Error('Order not found.');
        }
        return this.normalizeOrder(unwrapped);
      }),
    );
  }

  getByOrderNumber(orderNumber: string): Observable<Order> {
    const normalizedNumber = orderNumber.trim();
    if (!normalizedNumber) {
      return throwError(() => new Error('Order number is required.'));
    }

    return this.api
      .get<unknown>(`${this.endpoint}/by-number/${encodeURIComponent(normalizedNumber)}`)
      .pipe(
        map((raw) => {
          const unwrapped = this.unwrapEnvelope(raw);
          if (!this.isRecord(unwrapped)) {
            throw new Error('Order not found.');
          }
          return this.normalizeOrder(unwrapped);
        }),
      );
  }

  private normalizePagedOrders(
    raw: unknown,
    requestedPage: number,
    requestedPageSize: number,
  ): PagedOrdersResult {
    const unwrapped = this.unwrapEnvelope(raw);

    if (Array.isArray(unwrapped)) {
      const items = unwrapped
        .filter((entry): entry is UnknownRecord => this.isRecord(entry))
        .map((entry) => this.normalizeOrder(entry));
      return {
        items,
        totalCount: items.length,
        pageNumber: requestedPage,
        pageSize: requestedPageSize,
        totalPages: 1,
        hasExactTotal: false,
      };
    }

    if (this.isRecord(unwrapped)) {
      const rawItems =
        unwrapped['items'] ??
        unwrapped['Items'] ??
        unwrapped['orders'] ??
        unwrapped['Orders'] ??
        unwrapped['data'] ??
        unwrapped['Data'] ??
        unwrapped['records'] ??
        unwrapped['Records'] ??
        [];

      const items = Array.isArray(rawItems)
        ? rawItems
            .filter((entry): entry is UnknownRecord => this.isRecord(entry))
            .map((entry) => this.normalizeOrder(entry))
        : [];

      const rawTotal =
        unwrapped['totalCount'] ??
        unwrapped['TotalCount'] ??
        unwrapped['total'] ??
        unwrapped['Total'] ??
        unwrapped['totalItems'] ??
        unwrapped['TotalItems'] ??
        unwrapped['totalRecords'] ??
        unwrapped['TotalRecords'];

      const hasExactTotal =
        rawTotal !== undefined && rawTotal !== null && Number.isFinite(Number(rawTotal));
      const totalCount = hasExactTotal ? Math.max(0, Math.trunc(Number(rawTotal))) : items.length;

      const pageNumber = Math.max(
        1,
        this.readNumber(unwrapped, ['pageNumber', 'PageNumber', 'page', 'Page'], requestedPage),
      );
      const pageSize = Math.min(
        100,
        Math.max(
          1,
          this.readNumber(unwrapped, ['pageSize', 'PageSize'], requestedPageSize),
        ),
      );
      const computedPages = Math.max(1, Math.ceil(totalCount / pageSize));
      const totalPages = Math.max(
        1,
        this.readNumber(unwrapped, ['totalPages', 'TotalPages'], computedPages),
      );

      return {
        items,
        totalCount,
        pageNumber,
        pageSize,
        totalPages,
        hasExactTotal,
      };
    }

    return {
      items: [],
      totalCount: 0,
      pageNumber: requestedPage,
      pageSize: requestedPageSize,
      totalPages: 1,
      hasExactTotal: true,
    };
  }

  private normalizeOrder(record: UnknownRecord): Order {
    const rawItems = record['items'] ?? record['Items'];
    const rawPayments = record['paymentDetails'] ?? record['PaymentDetails'];

    return {
      orderId: Math.trunc(this.readNumber(record, ['orderId', 'OrderId', 'id', 'Id'], 0)),
      orderNumber: this.readString(record, ['orderNumber', 'OrderNumber']),
      customerId: Math.trunc(this.readNumber(record, ['customerId', 'CustomerId'], 0)),
      shippingFullName: this.readString(record, ['shippingFullName', 'ShippingFullName']),
      shippingPhone: this.readString(record, ['shippingPhone', 'ShippingPhone']),
      shippingAddressLine1: this.readString(record, [
        'shippingAddressLine1',
        'ShippingAddressLine1',
      ]),
      shippingCity: this.readString(record, ['shippingCity', 'ShippingCity']),
      shippingState: this.readString(record, ['shippingState', 'ShippingState']),
      shippingPostalCode: this.readString(record, ['shippingPostalCode', 'ShippingPostalCode']),
      gstIn: this.readNullableString(record, ['gstIn', 'GstIn', 'gstin', 'GSTIN']),
      subTotal: this.readNumber(record, ['subTotal', 'SubTotal'], 0),
      discountTotal: this.readNumber(record, ['discountTotal', 'DiscountTotal'], 0),
      isIgstApplied: this.readBoolean(record, ['isIgstApplied', 'IsIgstApplied'], false),
      iGstAmount: this.readNumber(record, ['iGstAmount', 'igstAmount', 'IGstAmount'], 0),
      cGstAmount: this.readNumber(record, ['cGstAmount', 'cgstAmount', 'CGstAmount'], 0),
      sGstAmount: this.readNumber(record, ['sGstAmount', 'sgstAmount', 'SGstAmount'], 0),
      taxTotal: this.readNumber(record, ['taxTotal', 'TaxTotal'], 0),
      shippingTotal: this.readNumber(record, ['shippingTotal', 'ShippingTotal'], 0),
      grandTotal: this.readNumber(record, ['grandTotal', 'GrandTotal'], 0),
      currencyCode: this.readString(record, ['currencyCode', 'CurrencyCode']) || 'INR',
      orderStatus: this.readString(record, ['orderStatus', 'OrderStatus']) || 'Pending',
      paymentStatus: this.readString(record, ['paymentStatus', 'PaymentStatus']) || 'Unpaid',
      createdAt: this.readString(record, ['createdAt', 'CreatedAt']),
      updatedAt: this.readString(record, ['updatedAt', 'UpdatedAt']),
      items: Array.isArray(rawItems)
        ? rawItems
            .filter((entry): entry is UnknownRecord => this.isRecord(entry))
            .map((entry) => this.normalizeOrderItem(entry))
        : [],
      paymentDetails: Array.isArray(rawPayments)
        ? rawPayments
            .filter((entry): entry is UnknownRecord => this.isRecord(entry))
            .map((entry) => this.normalizePaymentDetail(entry))
        : [],
    };
  }

  private normalizeOrderItem(record: UnknownRecord): OrderItem {
    return {
      orderItemId: Math.trunc(
        this.readNumber(record, ['orderItemId', 'OrderItemId', 'id', 'Id'], 0),
      ),
      orderId: Math.trunc(this.readNumber(record, ['orderId', 'OrderId'], 0)),
      productId: Math.trunc(this.readNumber(record, ['productId', 'ProductId'], 0)),
      sku: this.readString(record, ['sku', 'Sku', 'SKU']),
      productName: this.readString(record, ['productName', 'ProductName']),
      quantity: Math.trunc(this.readNumber(record, ['quantity', 'Quantity'], 0)),
      unitPrice: this.readNumber(record, ['unitPrice', 'UnitPrice'], 0),
      discountAmount: this.readNumber(record, ['discountAmount', 'DiscountAmount'], 0),
      isIgstApplied: this.readBoolean(record, ['isIgstApplied', 'IsIgstApplied'], false),
      iGstAmount: this.readNumber(record, ['iGstAmount', 'igstAmount', 'IGstAmount'], 0),
      cGstAmount: this.readNumber(record, ['cGstAmount', 'cgstAmount', 'CGstAmount'], 0),
      sGstAmount: this.readNumber(record, ['sGstAmount', 'sgstAmount', 'SGstAmount'], 0),
      taxAmount: this.readNumber(record, ['taxAmount', 'TaxAmount'], 0),
      lineTotal: this.readNumber(record, ['lineTotal', 'LineTotal'], 0),
      createdAt: this.readString(record, ['createdAt', 'CreatedAt']),
      updatedAt: this.readString(record, ['updatedAt', 'UpdatedAt']),
    };
  }

  private normalizePaymentDetail(record: UnknownRecord): OrderPaymentDetail {
    return {
      paymentId: Math.trunc(this.readNumber(record, ['paymentId', 'PaymentId', 'id', 'Id'], 0)),
      orderId: Math.trunc(this.readNumber(record, ['orderId', 'OrderId'], 0)),
      paymentMethod: this.readString(record, ['paymentMethod', 'PaymentMethod']),
      paymentGateway: this.readString(record, ['paymentGateway', 'PaymentGateway']),
      gatewayTransactionId: this.readString(record, [
        'gatewayTransactionId',
        'GatewayTransactionId',
      ]),
      razorpayOrderId: this.readNullableString(record, ['razorpayOrderId', 'RazorpayOrderId']),
      amountPaid: this.readNumber(record, ['amountPaid', 'AmountPaid'], 0),
      transactionStatus: this.readString(record, ['transactionStatus', 'TransactionStatus']),
      paidAt: this.readString(record, ['paidAt', 'PaidAt']),
      createdAt: this.readString(record, ['createdAt', 'CreatedAt']),
      updatedAt: this.readString(record, ['updatedAt', 'UpdatedAt']),
    };
  }

  private unwrapEnvelope(raw: unknown): unknown {
    if (!this.isRecord(raw)) {
      return raw;
    }

    const hasEnvelopeKeys = 'response' in raw || 'Response' in raw || 'statusCode' in raw || 'StatusCode' in raw;
    if (!hasEnvelopeKeys) {
      return raw;
    }

    const statusCode = raw['statusCode'] ?? raw['StatusCode'];
    const message = raw['message'] ?? raw['Message'];
    if (typeof statusCode === 'number' && (statusCode < 200 || statusCode >= 300)) {
      throw new Error(
        typeof message === 'string' && message.trim()
          ? message
          : `Request failed with status code ${statusCode}.`,
      );
    }

    if ('response' in raw) {
      return raw['response'];
    }
    if ('Response' in raw) {
      return raw['Response'];
    }
    return raw;
  }

  private isRecord(value: unknown): value is UnknownRecord {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }

  private readString(record: UnknownRecord, keys: readonly string[]): string {
    for (const key of keys) {
      const value = record[key];
      if (typeof value === 'string') {
        return value.trim();
      }
      if (typeof value === 'number') {
        return String(value);
      }
    }
    return '';
  }

  private readNullableString(record: UnknownRecord, keys: readonly string[]): string | null {
    for (const key of keys) {
      const value = record[key];
      if (value === null || value === undefined) {
        continue;
      }
      const trimmed = String(value).trim();
      return trimmed.length > 0 ? trimmed : null;
    }
    return null;
  }

  private readNumber(record: UnknownRecord, keys: readonly string[], fallback: number): number {
    for (const key of keys) {
      const value = record[key];
      if (value === null || value === undefined || value === '') {
        continue;
      }
      const parsed = Number(value);
      if (Number.isFinite(parsed)) {
        return parsed;
      }
    }
    return fallback;
  }

  private readBoolean(record: UnknownRecord, keys: readonly string[], fallback: boolean): boolean {
    for (const key of keys) {
      const value = record[key];
      if (typeof value === 'boolean') {
        return value;
      }
      if (typeof value === 'number') {
        return value !== 0;
      }
      if (typeof value === 'string') {
        const normalized = value.trim().toLowerCase();
        if (normalized === 'true' || normalized === '1') {
          return true;
        }
        if (normalized === 'false' || normalized === '0') {
          return false;
        }
      }
    }
    return fallback;
  }
}
