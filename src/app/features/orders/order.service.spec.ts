import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { Order, PagedOrdersResult } from './order.model';
import { OrderService } from './order.service';

describe('OrderService', () => {
  let service: OrderService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(OrderService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('requests paginated orders with clamped pageSize and optional status', () => {
    let result: PagedOrdersResult | undefined;
    service.getOrders({ pageNumber: 2, pageSize: 250, status: 'Pending' }).subscribe((res) => {
      result = res;
    });

    const req = httpMock.expectOne(
      (r) =>
        r.url === `${environment.apiBaseUrl}/b2c/orders` &&
        r.params.get('pageNumber') === '2' &&
        r.params.get('pageSize') === '100' &&
        r.params.get('status') === 'Pending',
    );
    expect(req.request.method).toBe('GET');
    req.flush({
      statusCode: 200,
      message: 'OK',
      response: {
        items: [
          {
            OrderId: 11,
            OrderNumber: 'ORD-2026-0011',
            CustomerId: 7,
            ShippingFullName: 'Asha Rao',
            ShippingPhone: '9876543210',
            ShippingAddressLine1: '42 MG Road',
            ShippingCity: 'Bengaluru',
            ShippingState: 'Karnataka',
            ShippingPostalCode: '560001',
            SubTotal: 1000,
            DiscountTotal: 50,
            IsIgstApplied: true,
            IGstAmount: 171,
            CGstAmount: 0,
            SGstAmount: 0,
            TaxTotal: 171,
            ShippingTotal: 40,
            GrandTotal: 1161,
            CurrencyCode: 'INR',
            OrderStatus: 'Pending',
            PaymentStatus: 'Unpaid',
            Items: [],
            PaymentDetails: [],
          },
        ],
        totalCount: 45,
        pageNumber: 2,
        pageSize: 100,
      },
    });

    expect(result?.hasExactTotal).toBe(true);
    expect(result?.totalCount).toBe(45);
    expect(result?.items[0].orderId).toBe(11);
    expect(result?.items[0].iGstAmount).toBe(171);
    expect(result?.items[0].isIgstApplied).toBe(true);
  });

  it('omits status query param when status is ALL and supports plain array response', () => {
    let result: PagedOrdersResult | undefined;
    service.getOrders({ pageNumber: 1, pageSize: 20, status: 'ALL' }).subscribe((res) => {
      result = res;
    });

    const req = httpMock.expectOne(
      (r) =>
        r.url === `${environment.apiBaseUrl}/b2c/orders` &&
        r.params.get('pageNumber') === '1' &&
        r.params.get('pageSize') === '20' &&
        !r.params.has('status'),
    );
    expect(req.request.method).toBe('GET');
    req.flush([
      {
        orderId: 1,
        orderNumber: 'ORD-1',
        customerId: 1,
        shippingFullName: 'Ravi',
        shippingPhone: '9000000000',
        shippingAddressLine1: '1 Main St',
        shippingCity: 'Pune',
        shippingState: 'MH',
        shippingPostalCode: '411001',
        subTotal: 500,
        discountTotal: 0,
        isIgstApplied: false,
        iGstAmount: 0,
        cGstAmount: 45,
        sGstAmount: 45,
        taxTotal: 90,
        shippingTotal: 0,
        grandTotal: 590,
        currencyCode: 'INR',
        orderStatus: 'Confirmed',
        paymentStatus: 'Paid',
        items: [],
        paymentDetails: [],
      },
    ]);

    expect(result?.hasExactTotal).toBe(false);
    expect(result?.items.length).toBe(1);
    expect(result?.items[0].cGstAmount).toBe(45);
  });

  it('fetches individual orders by ID and by order number', () => {
    let byIdOrder: Order | undefined;
    service.getById(99).subscribe((order) => {
      byIdOrder = order;
    });
    const byIdReq = httpMock.expectOne(`${environment.apiBaseUrl}/b2c/orders/99`);
    expect(byIdReq.request.method).toBe('GET');
    byIdReq.flush({
      orderId: 99,
      orderNumber: 'ORD/2026/0099',
      customerId: 3,
      shippingFullName: 'Meera Nair',
      shippingPhone: '9123456780',
      shippingAddressLine1: '12 Park Ave',
      shippingCity: 'Kochi',
      shippingState: 'Kerala',
      shippingPostalCode: '682001',
      gstIn: '32ABCDE1234F1Z5',
      subTotal: 200,
      discountTotal: 0,
      isIgstApplied: false,
      igstAmount: 0,
      cgstAmount: 18,
      sgstAmount: 18,
      taxTotal: 36,
      shippingTotal: 20,
      grandTotal: 256,
      currencyCode: 'INR',
      orderStatus: 'Delivered',
      paymentStatus: 'Paid',
      items: [
        {
          orderItemId: 5,
          orderId: 99,
          productId: 10,
          sku: 'SKU-10',
          productName: 'Notebook',
          quantity: 2,
          unitPrice: 100,
          discountAmount: 0,
          isIgstApplied: false,
          igstAmount: 0,
          cgstAmount: 18,
          sgstAmount: 18,
          taxAmount: 36,
          lineTotal: 236,
        },
      ],
      paymentDetails: [
        {
          paymentId: 8,
          orderId: 99,
          paymentMethod: 'UPI',
          paymentGateway: 'Razorpay',
          gatewayTransactionId: 'pay_123',
          razorpayOrderId: 'order_456',
          amountPaid: 256,
          transactionStatus: 'Captured',
          paidAt: '2026-12-20T10:00:00Z',
        },
      ],
    });

    expect(byIdOrder?.orderNumber).toBe('ORD/2026/0099');
    expect(byIdOrder?.items.length).toBe(1);
    expect(byIdOrder?.items[0].cGstAmount).toBe(18);
    expect(byIdOrder?.paymentDetails[0].razorpayOrderId).toBe('order_456');

    let byNumberOrder: Order | undefined;
    service.getByOrderNumber('ORD/2026/0099').subscribe((order) => {
      byNumberOrder = order;
    });
    const byNumberReq = httpMock.expectOne(
      `${environment.apiBaseUrl}/b2c/orders/by-number/ORD%2F2026%2F0099`,
    );
    expect(byNumberReq.request.method).toBe('GET');
    byNumberReq.flush({
      statusCode: 200,
      message: 'OK',
      response: { orderId: 99, orderNumber: 'ORD/2026/0099' },
    });

    expect(byNumberOrder?.orderId).toBe(99);
  });
});
