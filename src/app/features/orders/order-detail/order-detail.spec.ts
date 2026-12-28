import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { OrderDetailComponent } from './order-detail';

describe('OrderDetailComponent', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OrderDetailComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: { paramMap: of(convertToParamMap({ id: '42' })) },
        },
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('fetches and renders shipping, tax breakdown, line items, and payments', () => {
    const fixture = TestBed.createComponent(OrderDetailComponent);
    fixture.detectChanges();

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/b2c/orders/42`);
    expect(req.request.method).toBe('GET');
    req.flush({
      statusCode: 200,
      message: 'OK',
      response: {
        orderId: 42,
        orderNumber: 'ORD-2026-0042',
        customerId: 9,
        shippingFullName: 'Priya Menon',
        shippingPhone: '9888877777',
        shippingAddressLine1: '101 Indiranagar',
        shippingCity: 'Bengaluru',
        shippingState: 'Karnataka',
        shippingPostalCode: '560038',
        gstIn: '29ABCDE1234F1Z5',
        subTotal: 2000,
        discountTotal: 200,
        isIgstApplied: true,
        iGstAmount: 324,
        cGstAmount: 0,
        sGstAmount: 0,
        taxTotal: 324,
        shippingTotal: 50,
        grandTotal: 2174,
        currencyCode: 'INR',
        orderStatus: 'Shipped',
        paymentStatus: 'Paid',
        createdAt: '2026-12-22T12:00:00Z',
        updatedAt: '2026-12-23T08:30:00Z',
        items: [
          {
            orderItemId: 1,
            orderId: 42,
            productId: 201,
            sku: 'SKU-201',
            productName: 'Office Chair',
            quantity: 1,
            unitPrice: 2000,
            discountAmount: 200,
            isIgstApplied: true,
            iGstAmount: 324,
            cGstAmount: 0,
            sGstAmount: 0,
            taxAmount: 324,
            lineTotal: 2124,
          },
        ],
        paymentDetails: [
          {
            paymentId: 15,
            orderId: 42,
            paymentMethod: 'Card',
            paymentGateway: 'Razorpay',
            gatewayTransactionId: 'pay_ABC123',
            razorpayOrderId: 'order_XYZ789',
            amountPaid: 2174,
            transactionStatus: 'Captured',
            paidAt: '2026-12-22T12:05:00Z',
          },
        ],
      },
    });
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('ORD-2026-0042');
    expect(text).toContain('Priya Menon');
    expect(text).toContain('29ABCDE1234F1Z5');
    expect(text).toContain('IGST Applied');
    expect(text).toContain('Office Chair');
    expect(text).toContain('SKU-201');
    expect(text).toContain('pay_ABC123');
    expect(text).toContain('order_XYZ789');
  });

  it('shows an error state when loading the order fails', () => {
    const fixture = TestBed.createComponent(OrderDetailComponent);
    fixture.detectChanges();

    httpMock
      .expectOne(`${environment.apiBaseUrl}/b2c/orders/42`)
      .flush({ message: 'Order not found.' }, { status: 404, statusText: 'Not Found' });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'Order not found.',
    );
  });
});
