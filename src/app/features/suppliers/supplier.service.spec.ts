import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { SupplierRequest } from './supplier.model';
import { SupplierService } from './supplier.service';

describe('SupplierService', () => {
  let service: SupplierService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(SupplierService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('exposes getAll, getById, create, and update on /suppliers without a delete method', () => {
    expect('delete' in service).toBe(false);

    service.getAll().subscribe();
    const getAllReq = httpMock.expectOne(`${environment.apiBaseUrl}/suppliers`);
    expect(getAllReq.request.method).toBe('GET');
    getAllReq.flush({ statusCode: 200, message: 'OK', response: [] });

    const payload: SupplierRequest = {
      supplierLegalName: 'Sannila Infotainments',
      tradingName: 'Sannila Info',
      corporateAddress: 'S.No 142, The New Town, Santhi Medu',
      corporateCity: 'Coimbatore',
      corporateState: 'Tamil Nadu',
      corporateZipCode: '641019',
      corporateCountry: 'India',
      warehouseAddress: 'S.No 142, The New Town, Santhi Medu',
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
      productIds: [],
    };

    service.create(payload).subscribe();
    const createReq = httpMock.expectOne(`${environment.apiBaseUrl}/suppliers`);
    expect(createReq.request.method).toBe('POST');
    createReq.flush({ statusCode: 201, message: 'Successfully created', response: null });

    let fetched: unknown;
    service.getById(3).subscribe((res) => {
      fetched = res;
    });
    const getByIdReq = httpMock.expectOne(`${environment.apiBaseUrl}/suppliers/3`);
    expect(getByIdReq.request.method).toBe('GET');
    getByIdReq.flush({
      statusCode: 200,
      message: 'OK',
      response: { supplierId: 3, ...payload },
    });
    expect((fetched as { id: number }).id).toBe(3);

    service.update(3, payload).subscribe();
    const updateReq = httpMock.expectOne(`${environment.apiBaseUrl}/suppliers/3`);
    expect(updateReq.request.method).toBe('PUT');
    updateReq.flush({ statusCode: 200, message: 'Updated', response: null });
  });
});
