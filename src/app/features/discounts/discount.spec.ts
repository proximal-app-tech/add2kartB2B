import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { environment } from '../../../environments/environment';
import { DiscountComponent, DiscountStatusFilter } from './discount';
import { DiscountType } from './discount.model';

describe('DiscountComponent', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DiscountComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('lists products selected with autoDiscountId and filters by Active vs Scheduled / Expired', () => {
    const fixture = TestBed.createComponent(DiscountComponent);
    fixture.detectChanges();

    const yesterday = new Date(Date.now() - 86_400_000).toISOString();
    const tomorrow = new Date(Date.now() + 86_400_000).toISOString();
    const nextWeek = new Date(Date.now() + 7 * 86_400_000).toISOString();

    httpMock.expectOne(`${environment.apiBaseUrl}/product`).flush({
      statusCode: 200,
      message: 'OK',
      response: [
        {
          id: 101,
          supplierID: 1,
          productName: 'Sony WH-1000XM5',
          sku: 'SNY-XM5',
          brandName: 'Sony',
          productCategoryId: 1,
          price: 349.99,
          autoDiscountId: 1,
          isActive: true,
        },
        {
          id: 102,
          supplierID: 1,
          productName: 'Keychron K2',
          sku: 'KEY-K2',
          brandName: 'Keychron',
          productCategoryId: 1,
          price: 99,
          autoDiscountId: null,
          isActive: true,
        },
      ],
    });

    httpMock.expectOne(`${environment.apiBaseUrl}/discount`).flush({
      statusCode: 200,
      message: 'OK',
      response: [
        {
          id: 1,
          discountName: 'LIVE10',
          discountType: DiscountType.Percentage,
          discountValue: 10,
          startDate: yesterday,
          endDate: tomorrow,
          autoDiscountProducts: [],
          isActive: true,
        },
        {
          id: 2,
          discountName: 'UPCOMING500',
          discountType: DiscountType.Flat,
          discountValue: 500,
          startDate: tomorrow,
          endDate: nextWeek,
          autoDiscountProducts: [],
          isActive: true,
        },
      ],
    });
    fixture.detectChanges();

    const rows = fixture.nativeElement.querySelectorAll('tr.mat-mdc-row:not(.mat-mdc-no-data-row)');
    expect(rows.length).toBe(2);
    expect(rows[0].textContent).toContain('10%');
    expect(rows[0].textContent).toContain('Sony WH-1000XM5');
    expect(rows[1].textContent).toContain('₹500');
    expect(rows[1].textContent).toContain('None');

    const component = fixture.componentInstance as unknown as {
      onStatusFilterChange: (filter: DiscountStatusFilter) => void;
    };
    component.onStatusFilterChange('ACTIVE');
    fixture.detectChanges();

    const activeRows = fixture.nativeElement.querySelectorAll(
      'tr.mat-mdc-row:not(.mat-mdc-no-data-row)',
    );
    expect(activeRows.length).toBe(1);
    expect(activeRows[0].textContent).toContain('LIVE10');
  });

  it('deletes a discount after confirmation and refreshes the list', () => {
    const fixture = TestBed.createComponent(DiscountComponent);
    const dialog = TestBed.inject(MatDialog);
    vi.spyOn(dialog, 'open').mockReturnValue({
      afterClosed: () => of(true),
    } as never);

    fixture.detectChanges();

    httpMock.expectOne(`${environment.apiBaseUrl}/product`).flush({
      statusCode: 200,
      message: 'OK',
      response: [],
    });

    httpMock.expectOne(`${environment.apiBaseUrl}/discount`).flush({
      statusCode: 200,
      message: 'OK',
      response: [
        {
          id: 1,
          discountName: 'NEW10%',
          discountType: DiscountType.Percentage,
          discountValue: 10,
          startDate: '2026-11-08T02:21:04.031Z',
          endDate: '2026-11-10T02:21:04.031Z',
          autoDiscountProducts: [],
          isActive: true,
        },
      ],
    });
    fixture.detectChanges();

    const deleteBtn = fixture.nativeElement.querySelector(
      'button[aria-label="Delete NEW10%"]',
    ) as HTMLButtonElement;
    deleteBtn.click();

    const deleteReq = httpMock.expectOne(`${environment.apiBaseUrl}/discount/1`);
    expect(deleteReq.request.method).toBe('DELETE');
    deleteReq.flush({ statusCode: 200, message: 'Deleted', response: null });

    httpMock
      .expectOne(`${environment.apiBaseUrl}/product`)
      .flush({ statusCode: 200, message: 'OK', response: [] });
    httpMock
      .expectOne(`${environment.apiBaseUrl}/discount`)
      .flush({ statusCode: 200, message: 'OK', response: [] });
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelectorAll('tr.mat-mdc-row:not(.mat-mdc-no-data-row)').length,
    ).toBe(0);
  });
});
