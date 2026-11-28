import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { ProductCategoryService } from './product-category.service';

describe('ProductCategoryService', () => {
  let service: ProductCategoryService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(ProductCategoryService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('performs getAll, getById, create, update, and delete on /ProductCategories', () => {
    service.getAll().subscribe();
    const getAllReq = httpMock.expectOne(`${environment.apiBaseUrl}/ProductCategories`);
    expect(getAllReq.request.method).toBe('GET');
    getAllReq.flush({ statusCode: 200, message: 'OK', response: [] });

    service
      .create({
        subcategoryId: 6,
        name: 'Remote Cars',
        slug: 'remote-cars',
        description: 'Remote cars for childer',
        isActive: true,
      })
      .subscribe();
    const createReq = httpMock.expectOne(`${environment.apiBaseUrl}/ProductCategories`);
    expect(createReq.request.method).toBe('POST');
    createReq.flush({ statusCode: 201, message: 'Successfully created', response: null });

    service.getById(6).subscribe();
    const getByIdReq = httpMock.expectOne(`${environment.apiBaseUrl}/ProductCategories/6`);
    expect(getByIdReq.request.method).toBe('GET');
    getByIdReq.flush({
      statusCode: 200,
      message: 'OK',
      response: {
        id: 6,
        subcategoryId: 6,
        name: 'Remote Cars',
        slug: 'remote-cars',
        description: 'Remote cars for childer',
        isActive: true,
      },
    });

    service
      .update(6, {
        subcategoryId: 5,
        name: 'Remote Cars..',
        slug: 'remote-cars',
        description: 'Remote cars for childern..',
        isActive: true,
      })
      .subscribe();
    const updateReq = httpMock.expectOne(`${environment.apiBaseUrl}/ProductCategories/6`);
    expect(updateReq.request.method).toBe('PUT');
    updateReq.flush({ statusCode: 200, message: 'Updated', response: null });

    service.delete(6).subscribe();
    const deleteReq = httpMock.expectOne(`${environment.apiBaseUrl}/ProductCategories/6`);
    expect(deleteReq.request.method).toBe('DELETE');
    deleteReq.flush({ statusCode: 200, message: 'Deleted', response: null });
  });
});
