import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { TaxComponentService } from './tax-component.service';

describe('TaxComponentService', () => {
  let service: TaxComponentService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(TaxComponentService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('performs getAll, getById, create, update, and delete on /taxComponent', () => {
    service.getAll().subscribe();
    const getAllReq = httpMock.expectOne(`${environment.apiBaseUrl}/taxComponent`);
    expect(getAllReq.request.method).toBe('GET');
    getAllReq.flush({ statusCode: 200, message: 'OK', response: [] });

    service
      .create({
        taxGroupId: 1,
        componentCode: 'cgst9',
        componentName: 'CGST',
        ratePercent: 9,
        sortOrder: 1,
      })
      .subscribe();
    const createReq = httpMock.expectOne(`${environment.apiBaseUrl}/taxComponent`);
    expect(createReq.request.method).toBe('POST');
    createReq.flush({ statusCode: 201, message: 'Successfully created', response: null });

    service.getById(2).subscribe();
    const getByIdReq = httpMock.expectOne(`${environment.apiBaseUrl}/taxComponent/2`);
    expect(getByIdReq.request.method).toBe('GET');
    getByIdReq.flush({
      statusCode: 200,
      message: 'OK',
      response: {
        id: 2,
        taxGroupId: 1,
        componentCode: 'cgst9',
        componentName: 'CGST',
        ratePercent: 9,
        sortOrder: 1,
      },
    });

    service
      .update(2, {
        taxGroupId: 1,
        componentCode: 'sgst9',
        componentName: 'SGST',
        ratePercent: 9,
        sortOrder: 1,
      })
      .subscribe();
    const updateReq = httpMock.expectOne(`${environment.apiBaseUrl}/taxComponent/2`);
    expect(updateReq.request.method).toBe('PUT');
    updateReq.flush({ statusCode: 200, message: 'Updated', response: null });

    service.delete(2).subscribe();
    const deleteReq = httpMock.expectOne(`${environment.apiBaseUrl}/taxComponent/2`);
    expect(deleteReq.request.method).toBe('DELETE');
    deleteReq.flush({ statusCode: 200, message: 'Deleted', response: null });
  });

  it('normalizes componentId alias and array-wrapped getById response', () => {
    let loaded: unknown;
    service.getById(9).subscribe((res) => {
      loaded = res;
    });

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/taxComponent/9`);
    req.flush({
      statusCode: 200,
      message: 'OK',
      response: [
        {
          componentId: 9,
          taxGroupId: 2,
          componentCode: 'igst18',
          componentName: 'IGST',
          ratePercent: 18,
          sortOrder: 1,
        },
      ],
    });

    expect(loaded).toEqual({
      id: 9,
      taxGroupId: 2,
      taxGroupName: undefined,
      componentCode: 'igst18',
      componentName: 'IGST',
      ratePercent: 18,
      sortOrder: 1,
    });
  });
});
