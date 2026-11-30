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

  it('formats type/value/product counts and filters by Active vs Scheduled / Expired', () => {
    const fixture = TestBed.createComponent(DiscountComponent);
    fixture.detectChanges();

    const yesterday = new Date(Date.now() - 86_400_000).toISOString();
    const tomorrow = new Date(Date.now() + 86_400_000).toISOString();
    const nextWeek = new Date(Date.now() + 7 * 86_400_000).toISOString();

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
          autoDiscountProducts: [101, 102],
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
    expect(rows[0].textContent).toContain('2 products');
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
      .expectOne(`${environment.apiBaseUrl}/discount`)
      .flush({ statusCode: 200, message: 'OK', response: [] });
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelectorAll('tr.mat-mdc-row:not(.mat-mdc-no-data-row)').length,
    ).toBe(0);
  });
});
