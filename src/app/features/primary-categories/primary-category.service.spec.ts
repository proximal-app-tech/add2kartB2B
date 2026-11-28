import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { PrimaryCategoryService } from './primary-category.service';

describe('PrimaryCategoryService', () => {
  let service: PrimaryCategoryService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(PrimaryCategoryService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('fetches all primary categories via GET /primaryCategories', () => {
    let items: unknown[] = [];
    service.getAll().subscribe((res) => {
      items = res;
    });

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/primaryCategories`);
    expect(req.request.method).toBe('GET');
    req.flush({
      statusCode: 200,
      message: 'OK',
      response: [
        {
          id: 1,
          name: 'Furnitures',
          slug: 'furnitures',
          description: 'Furnitures for home..',
          isActive: true,
        },
      ],
    });

    expect(items.length).toBe(1);
  });

  it('creates, updates, fetches by id, and deletes primary categories', () => {
    service
      .create({
        name: 'Furnitures',
        slug: 'furnitures',
        description: 'Furnitures for home..',
        isActive: true,
      })
      .subscribe();
    const createReq = httpMock.expectOne(`${environment.apiBaseUrl}/primaryCategories`);
    expect(createReq.request.method).toBe('POST');
    createReq.flush({ statusCode: 201, message: 'Successfully created', response: null });

    service.getById(5).subscribe();
    const getByIdReq = httpMock.expectOne(`${environment.apiBaseUrl}/primaryCategories/5`);
    expect(getByIdReq.request.method).toBe('GET');
    getByIdReq.flush({
      statusCode: 200,
      message: 'OK',
      response: {
        id: 5,
        name: 'Toy & Kids Play',
        slug: 'toys',
        description: 'Toys for childern',
        isActive: true,
      },
    });

    service
      .update(5, {
        name: 'Toy & Kids Play',
        slug: 'toys',
        description: 'Toys for childern',
        isActive: true,
      })
      .subscribe();
    const updateReq = httpMock.expectOne(`${environment.apiBaseUrl}/primaryCategories/5`);
    expect(updateReq.request.method).toBe('PUT');
    updateReq.flush({ statusCode: 200, message: 'Updated', response: null });

    service.delete(5).subscribe();
    const deleteReq = httpMock.expectOne(`${environment.apiBaseUrl}/primaryCategories/5`);
    expect(deleteReq.request.method).toBe('DELETE');
    deleteReq.flush({ statusCode: 200, message: 'Deleted', response: null });
  });
});
