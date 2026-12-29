import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { environment } from '../../../environments/environment';
import { DiscountType } from '../discounts/discount.model';
import { ProductComponent } from './product';

describe('ProductComponent', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProductComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('resolves category, supplier, and discount names and supports filtering', () => {
    const fixture = TestBed.createComponent(ProductComponent);
    fixture.detectChanges();

    httpMock.expectOne(`${environment.apiBaseUrl}/suppliers`).flush({
      statusCode: 200,
      message: 'OK',
      response: [
        {
          id: 1,
          supplierLegalName: 'Apex Wholesale LLP',
          tradingName: 'Apex Wholesale',
          isFSSAICertification: false,
        },
      ],
    });

    httpMock.expectOne(`${environment.apiBaseUrl}/ProductCategories`).flush({
      statusCode: 200,
      message: 'OK',
      response: [{ id: 1, subcategoryId: 1, name: 'Audio', slug: 'audio', description: '', isActive: true }],
    });

    httpMock.expectOne(`${environment.apiBaseUrl}/discount`).flush({
      statusCode: 200,
      message: 'OK',
      response: [
        {
          id: 9,
          discountName: 'NEW10%',
          discountType: DiscountType.Percentage,
          discountValue: 10,
          startDate: '',
          endDate: '',
          autoDiscountProducts: [],
          isActive: true,
        },
      ],
    });

    httpMock.expectOne(`${environment.apiBaseUrl}/taxGroup`).flush({
      statusCode: 200,
      message: 'OK',
      response: [
        {
          id: 4,
          taxCode: 'GST18',
          taxName: 'GST 18%',
          isActive: true,
        },
      ],
    });

    httpMock.expectOne(`${environment.apiBaseUrl}/product`).flush({
      statusCode: 200,
      message: 'OK',
      response: [
        {
          id: 1,
          supplierID: 1,
          productName: 'Sony WH-1000XM5',
          sku: 'SNY-XM5',
          globalIdentifier: '027242923232',
          brandName: 'Sony',
          productCategoryId: 1,
          shortDescription: 'Headphones',
          longDescription: '',
          keyFeatures: [],
          images: [],
          productVideos: [],
          variantValue: 250,
          unitOfMeasure: 'g',
          price: 349.99,
          Weight_in_kg: 0.35,
          taxGroupId: 4,
          autoDiscountId: 9,
          isReturnEligible: true,
          returnConditions: [],
          isExchangeEligible: true,
          exchangeConditions: [],
          isActive: true,
        },
        {
          id: 2,
          supplierID: 1,
          productName: 'Mechanical Keyboard',
          sku: 'KEY-100',
          globalIdentifier: '',
          brandName: 'Keychron',
          productCategoryId: 1,
          shortDescription: '',
          longDescription: '',
          keyFeatures: [],
          images: [],
          productVideos: [],
          variantValue: 800,
          unitOfMeasure: 'g',
          price: null,
          stockValue: null,
          isMultipleVariant: true,
          variantList: [
            { variant: 'Black - TKL', price: 120, stockValue: 15, Weight_in_kg: 0.8 },
            { variant: 'White - Full', price: 150, stockValue: 8, Weight_in_kg: 1.1 },
          ],
          autoDiscountId: null,
          isReturnEligible: false,
          returnConditions: [],
          isExchangeEligible: false,
          exchangeConditions: [],
          isActive: true,
        },
      ],
    });
    fixture.detectChanges();

    const rows = fixture.nativeElement.querySelectorAll('tr.mat-mdc-row:not(.mat-mdc-no-data-row)');
    expect(rows.length).toBe(2);
    expect(rows[0].textContent).toContain('Audio');
    expect(rows[0].textContent).toContain('Apex Wholesale');
    expect(rows[0].textContent).toContain('0.35 kg');
    expect(rows[0].textContent).toContain('GST 18% (GST18)');
    expect(rows[0].textContent).toContain('NEW10%');
    expect(rows[1].textContent).toContain('120.00');
    expect(rows[1].textContent).toContain('150.00');
    expect(rows[1].textContent).toContain('2 variants');

    const searchInput = fixture.nativeElement.querySelector('input[type="search"]') as HTMLInputElement;
    searchInput.value = 'SNY-XM5';
    searchInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const filteredRows = fixture.nativeElement.querySelectorAll(
      'tr.mat-mdc-row:not(.mat-mdc-no-data-row)',
    );
    expect(filteredRows.length).toBe(1);
    expect(filteredRows[0].textContent).toContain('Sony WH-1000XM5');
  });

  it('deletes a product after confirmation and reloads data', () => {
    const fixture = TestBed.createComponent(ProductComponent);
    const dialog = TestBed.inject(MatDialog);
    vi.spyOn(dialog, 'open').mockReturnValue({
      afterClosed: () => of(true),
    } as never);

    fixture.detectChanges();

    httpMock.expectOne(`${environment.apiBaseUrl}/suppliers`).flush({ statusCode: 200, message: 'OK', response: [] });
    httpMock.expectOne(`${environment.apiBaseUrl}/ProductCategories`).flush({ statusCode: 200, message: 'OK', response: [] });
    httpMock.expectOne(`${environment.apiBaseUrl}/discount`).flush({ statusCode: 200, message: 'OK', response: [] });
    httpMock.expectOne(`${environment.apiBaseUrl}/taxGroup`).flush({ statusCode: 200, message: 'OK', response: [] });
    httpMock.expectOne(`${environment.apiBaseUrl}/product`).flush({
      statusCode: 200,
      message: 'OK',
      response: [
        {
          id: 55,
          supplierID: 1,
          productName: 'Sony WH-1000XM5',
          sku: 'SNY-XM5',
          brandName: 'Sony',
          productCategoryId: 1,
          price: 349.99,
          isActive: true,
        },
      ],
    });
    fixture.detectChanges();

    const deleteBtn = fixture.nativeElement.querySelector(
      'button[aria-label="Delete Sony WH-1000XM5"]',
    ) as HTMLButtonElement;
    deleteBtn.click();

    const deleteReq = httpMock.expectOne(`${environment.apiBaseUrl}/product/55`);
    expect(deleteReq.request.method).toBe('DELETE');
    deleteReq.flush({ statusCode: 200, message: 'Deleted', response: null });

    httpMock.expectOne(`${environment.apiBaseUrl}/suppliers`).flush({ statusCode: 200, message: 'OK', response: [] });
    httpMock.expectOne(`${environment.apiBaseUrl}/ProductCategories`).flush({ statusCode: 200, message: 'OK', response: [] });
    httpMock.expectOne(`${environment.apiBaseUrl}/discount`).flush({ statusCode: 200, message: 'OK', response: [] });
    httpMock.expectOne(`${environment.apiBaseUrl}/taxGroup`).flush({ statusCode: 200, message: 'OK', response: [] });
    httpMock.expectOne(`${environment.apiBaseUrl}/product`).flush({ statusCode: 200, message: 'OK', response: [] });
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelectorAll('tr.mat-mdc-row:not(.mat-mdc-no-data-row)').length,
    ).toBe(0);
  });
});
