import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { SubcategoryService } from './subcategory.service';

describe('SubcategoryService', () => {
  let service: SubcategoryService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(SubcategoryService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('performs getAll, getById, create, update, and delete on /subcategories', () => {
    service.getAll().subscribe();
    const getAllReq = httpMock.expectOne(`${environment.apiBaseUrl}/subcategories`);
    expect(getAllReq.request.method).toBe('GET');
    getAllReq.flush({ statusCode: 200, message: 'OK', response: [] });

    service
      .create({
        primaryCategoryId: 12,
        name: 'Remote Toys',
        slug: 'remote-toys',
        description: 'Remote controll toys',
        isActive: true,
      })
      .subscribe();
    const createReq = httpMock.expectOne(`${environment.apiBaseUrl}/subcategories`);
    expect(createReq.request.method).toBe('POST');
    createReq.flush({ statusCode: 201, message: 'Successfully created', response: null });

    service.getById(4).subscribe();
    const getByIdReq = httpMock.expectOne(`${environment.apiBaseUrl}/subcategories/4`);
    expect(getByIdReq.request.method).toBe('GET');
    getByIdReq.flush({
      statusCode: 200,
      message: 'OK',
      response: {
        id: 4,
        primaryCategoryId: 12,
        name: 'Remote Toys',
        slug: 'remote-toys',
        description: 'Remote controll toys',
        isActive: true,
      },
    });

    service
      .update(4, {
        primaryCategoryId: 1,
        name: 'Remote Toyss',
        slug: 'remote-toyss',
        description: 'Remote controll toys..',
        isActive: true,
      })
      .subscribe();
    const updateReq = httpMock.expectOne(`${environment.apiBaseUrl}/subcategories/4`);
    expect(updateReq.request.method).toBe('PUT');
    updateReq.flush({ statusCode: 200, message: 'Updated', response: null });

    service.delete(4).subscribe();
    const deleteReq = httpMock.expectOne(`${environment.apiBaseUrl}/subcategories/4`);
    expect(deleteReq.request.method).toBe('DELETE');
    deleteReq.flush({ statusCode: 200, message: 'Deleted', response: null });
  });
});
