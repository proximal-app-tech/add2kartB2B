import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { OrdersComponent } from './orders';

describe('OrdersComponent', () => {
  let httpMock: HttpTestingController;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OrdersComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('loads and displays orders and refetches when status filter changes', () => {
    const fixture = TestBed.createComponent(OrdersComponent);
    fixture.detectChanges();

    const initialReq = httpMock.expectOne(
      (r) =>
        r.url === `${environment.apiBaseUrl}/b2c/orders` &&
        r.params.get('pageNumber') === '1' &&
        r.params.get('pageSize') === '20' &&
        !r.params.has('status'),
    );
    initialReq.flush({
      statusCode: 200,
      message: 'OK',
      response: {
        items: [
          {
            orderId: 101,
            orderNumber: 'ORD-101',
            customerId: 5,
            shippingFullName: 'Anita Sharma',
            shippingPhone: '9876543210',
            shippingAddressLine1: '10 Residency Rd',
            shippingCity: 'Bengaluru',
            shippingState: 'Karnataka',
            shippingPostalCode: '560025',
            subTotal: 1000,
            discountTotal: 0,
            isIgstApplied: false,
            iGstAmount: 0,
            cGstAmount: 90,
            sGstAmount: 90,
            taxTotal: 180,
            shippingTotal: 0,
            grandTotal: 1180,
            currencyCode: 'INR',
            orderStatus: 'Pending',
            paymentStatus: 'Unpaid',
            createdAt: '2026-12-20T09:00:00Z',
            updatedAt: '2026-12-20T09:00:00Z',
            items: [],
            paymentDetails: [],
          },
        ],
        totalCount: 1,
        pageNumber: 1,
        pageSize: 20,
      },
    });
    fixture.detectChanges();

    const rows = fixture.nativeElement.querySelectorAll('tr.mat-mdc-row:not(.mat-mdc-no-data-row)');
    expect(rows.length).toBe(1);
    expect(rows[0].textContent).toContain('ORD-101');
    expect(rows[0].textContent).toContain('Anita Sharma');

    const component = fixture.componentInstance as unknown as {
      onStatusChange: (status: string) => void;
    };
    component.onStatusChange('Shipped');

    const filteredReq = httpMock.expectOne(
      (r) =>
        r.url === `${environment.apiBaseUrl}/b2c/orders` &&
        r.params.get('pageNumber') === '1' &&
        r.params.get('pageSize') === '20' &&
        r.params.get('status') === 'Shipped',
    );
    filteredReq.flush({ items: [], totalCount: 0, pageNumber: 1, pageSize: 20 });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('No orders found with status "Shipped".');
  });

  it('looks up an order by order number and navigates to its detail page', () => {
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(OrdersComponent);
    fixture.detectChanges();

    httpMock
      .expectOne((r) => r.url === `${environment.apiBaseUrl}/b2c/orders`)
      .flush({ items: [], totalCount: 0, pageNumber: 1, pageSize: 20 });
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector(
      'input[aria-label="Enter order number"]',
    ) as HTMLInputElement;
    input.value = 'ORD-555';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const form = fixture.nativeElement.querySelector('.lookup-form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit'));

    const lookupReq = httpMock.expectOne(
      `${environment.apiBaseUrl}/b2c/orders/by-number/ORD-555`,
    );
    expect(lookupReq.request.method).toBe('GET');
    lookupReq.flush({
      orderId: 555,
      orderNumber: 'ORD-555',
      orderStatus: 'Confirmed',
      paymentStatus: 'Paid',
      items: [],
      paymentDetails: [],
    });

    expect(navigateSpy).toHaveBeenCalledWith(
      ['/orders', 555],
      expect.objectContaining({
        state: expect.objectContaining({
          order: expect.objectContaining({ orderId: 555, orderNumber: 'ORD-555' }),
        }),
      }),
    );
  });
});
