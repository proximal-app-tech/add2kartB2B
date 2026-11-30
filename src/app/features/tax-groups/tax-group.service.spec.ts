import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { TaxGroupService } from './tax-group.service';

describe('TaxGroupService', () => {
  let service: TaxGroupService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(TaxGroupService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('performs getAll, getById, create, update, and delete on /taxGroup', () => {
    service.getAll().subscribe();
    const getAllReq = httpMock.expectOne(`${environment.apiBaseUrl}/taxGroup`);
    expect(getAllReq.request.method).toBe('GET');
    getAllReq.flush({ statusCode: 200, message: 'OK', response: [] });

    service.create({ taxCode: 'GST18', taxName: 'GST 18%', isActive: true }).subscribe();
    const createReq = httpMock.expectOne(`${environment.apiBaseUrl}/taxGroup`);
    expect(createReq.request.method).toBe('POST');
    createReq.flush({ statusCode: 201, message: 'Successfully created', response: null });

    service.getById(1).subscribe();
    const getByIdReq = httpMock.expectOne(`${environment.apiBaseUrl}/taxGroup/1`);
    expect(getByIdReq.request.method).toBe('GET');
    getByIdReq.flush({
      statusCode: 200,
      message: 'OK',
      response: { id: 1, taxCode: 'GST18', taxName: 'GST 18%', isActive: true },
    });

    service.update(1, { taxCode: 'GST18', taxName: 'GST 18%', isActive: true }).subscribe();
    const updateReq = httpMock.expectOne(`${environment.apiBaseUrl}/taxGroup/1`);
    expect(updateReq.request.method).toBe('PUT');
    updateReq.flush({ statusCode: 200, message: 'Updated', response: null });

    service.delete(1).subscribe();
    const deleteReq = httpMock.expectOne(`${environment.apiBaseUrl}/taxGroup/1`);
    expect(deleteReq.request.method).toBe('DELETE');
    deleteReq.flush({ statusCode: 200, message: 'Deleted', response: null });
  });

  it('normalizes taxGroupId alias to id when backend DTO omits id', () => {
    let groups: { id: number | string; taxCode: string; taxName: string; isActive: boolean }[] =
      [];
    service.getAll().subscribe((res) => {
      groups = res;
    });

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/taxGroup`);
    req.flush({
      statusCode: 200,
      message: 'OK',
      response: [{ taxGroupId: 7, taxCode: 'GST18', taxName: 'GST 18%', isActive: true }],
    });

    expect(groups).toEqual([
      { id: 7, taxCode: 'GST18', taxName: 'GST 18%', isActive: true },
    ]);
  });
});
