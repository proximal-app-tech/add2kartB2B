import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { DiscountType } from './discount.model';
import { DiscountService } from './discount.service';

describe('DiscountService', () => {
  let service: DiscountService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(DiscountService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('performs getAll, getById, create, update, and delete on /discount', () => {
    service.getAll().subscribe();
    const getAllReq = httpMock.expectOne(`${environment.apiBaseUrl}/discount`);
    expect(getAllReq.request.method).toBe('GET');
    getAllReq.flush({ statusCode: 200, message: 'OK', response: [] });

    service
      .create({
        discountName: 'NEW10%',
        discountType: DiscountType.Percentage,
        discountValue: 10,
        startDate: '2026-11-08T02:21:04.031Z',
        endDate: '2026-11-10T02:21:04.031Z',
        autoDiscountProducts: [],
        isActive: true,
      })
      .subscribe();
    const createReq = httpMock.expectOne(`${environment.apiBaseUrl}/discount`);
    expect(createReq.request.method).toBe('POST');
    createReq.flush({ statusCode: 201, message: 'Successfully created', response: null });

    let loadedDiscount: unknown;
    service.getById(4).subscribe((res) => {
      loadedDiscount = res;
    });
    const getByIdReq = httpMock.expectOne(`${environment.apiBaseUrl}/discount/4`);
    expect(getByIdReq.request.method).toBe('GET');
    getByIdReq.flush({
      statusCode: 200,
      message: 'OK',
      response: {
        discountId: 4,
        discountName: 'NEW10%',
        discountType: 1,
        discountValue: 10,
        startDate: '2026-11-08T02:21:04.031Z',
        endDate: '2026-11-10T02:21:04.031Z',
        autoDiscountProducts: [101, 202],
        isActive: true,
      },
    });

    expect(loadedDiscount).toEqual({
      id: 4,
      discountName: 'NEW10%',
      discountType: DiscountType.Percentage,
      discountValue: 10,
      startDate: '2026-11-08T02:21:04.031Z',
      endDate: '2026-11-10T02:21:04.031Z',
      autoDiscountProducts: [101, 202],
      isActive: true,
    });

    service
      .update(4, {
        discountName: 'NEW5%',
        discountType: DiscountType.Flat,
        discountValue: 50,
        startDate: '2026-11-08T02:21:04.031Z',
        endDate: '2026-11-10T02:21:04.031Z',
        autoDiscountProducts: [101],
        isActive: true,
      })
      .subscribe();
    const updateReq = httpMock.expectOne(`${environment.apiBaseUrl}/discount/4`);
    expect(updateReq.request.method).toBe('PUT');
    updateReq.flush({ statusCode: 200, message: 'Updated', response: null });

    service.delete(4).subscribe();
    const deleteReq = httpMock.expectOne(`${environment.apiBaseUrl}/discount/4`);
    expect(deleteReq.request.method).toBe('DELETE');
    deleteReq.flush({ statusCode: 200, message: 'Deleted', response: null });
  });
});
