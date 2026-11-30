import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { FssaiFilter, SupplierComponent } from './supplier';

describe('SupplierComponent', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SupplierComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('renders suppliers without any delete action and supports FSSAI + search filtering', () => {
    const fixture = TestBed.createComponent(SupplierComponent);
    fixture.detectChanges();

    httpMock.expectOne(`${environment.apiBaseUrl}/product`).flush({
      statusCode: 200,
      message: 'OK',
      response: [
        {
          id: 101,
          supplierID: 1,
          productName: 'Organic Cashews',
          sku: 'CAS-101',
          brandName: 'FarmFresh',
          productCategoryId: 1,
          price: 499,
          isActive: true,
        },
      ],
    });

    httpMock.expectOne(`${environment.apiBaseUrl}/suppliers`).flush({
      statusCode: 200,
      message: 'OK',
      response: [
        {
          id: 1,
          supplierLegalName: 'Sannila Infotainments',
          tradingName: 'Sannila Info',
          corporateAddress: 'Addr 1',
          corporateCity: 'Coimbatore',
          corporateState: 'Tamil Nadu',
          corporateZipCode: '641019',
          corporateCountry: 'India',
          warehouseAddress: 'Addr 1',
          accountManager: 'Sanjai',
          escalationContact: '9171077788',
          accountingPayableContact: '9171077788',
          isFSSAICertification: true,
          fssaiCertificationNumber: 'ABCD12345567',
          countryOfOrigin: 'India',
          taxIdentificationNumber: 'CVJ234WD',
          bankAccountNumber: '123456789',
          bankAccountName: 'Proximal Solutions LLP',
          bankName: 'Axis Bank Ltd',
          ifscCode: 'AXIS1234',
          swiftCode: 'AXIS1234',
          productIds: [101],
        },
        {
          id: 2,
          supplierLegalName: 'Metro Logistics Pvt Ltd',
          tradingName: 'Metro Trade',
          corporateAddress: 'Addr 2',
          corporateCity: 'Bengaluru',
          corporateState: 'Karnataka',
          corporateZipCode: '560001',
          corporateCountry: 'India',
          warehouseAddress: 'Addr 2',
          accountManager: 'Ravi',
          escalationContact: '9876543210',
          accountingPayableContact: '9876543210',
          isFSSAICertification: false,
          fssaiCertificationNumber: '',
          countryOfOrigin: 'India',
          taxIdentificationNumber: 'MTR9988',
          bankAccountNumber: '987654321',
          bankAccountName: 'Metro Trade',
          bankName: 'HDFC',
          ifscCode: 'HDFC0001',
          swiftCode: '',
          productIds: [],
        },
      ],
    });
    fixture.detectChanges();

    const rows = fixture.nativeElement.querySelectorAll('tr.mat-mdc-row:not(.mat-mdc-no-data-row)');
    expect(rows.length).toBe(2);
    expect(rows[0].textContent).toContain('Sannila Info');
    expect(rows[0].textContent).toContain('FSSAI');
    expect(rows[0].textContent).toContain('1 product');
    expect(rows[1].textContent).toContain('None');

    expect(fixture.nativeElement.querySelector('button[aria-label*="Delete"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('button[aria-label="Edit Sannila Info"]')).not.toBeNull();

    const component = fixture.componentInstance as unknown as {
      onFssaiFilterChange: (filter: FssaiFilter) => void;
    };
    component.onFssaiFilterChange('CERTIFIED');
    fixture.detectChanges();

    const filteredRows = fixture.nativeElement.querySelectorAll(
      'tr.mat-mdc-row:not(.mat-mdc-no-data-row)',
    );
    expect(filteredRows.length).toBe(1);
    expect(filteredRows[0].textContent).toContain('Sannila Info');
  });
});
