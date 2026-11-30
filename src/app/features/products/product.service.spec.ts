import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { ProductService } from './product.service';

describe('ProductService', () => {
  let service: ProductService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(ProductService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('performs getAll, getById, create, update, and delete on /product', () => {
    service.getAll().subscribe();
    const getAllReq = httpMock.expectOne(`${environment.apiBaseUrl}/product`);
    expect(getAllReq.request.method).toBe('GET');
    getAllReq.flush({ statusCode: 200, message: 'OK', response: [] });

    service
      .create({
        supplierID: 1,
        productName: 'Sony WH-1000XM5',
        sku: 'SNY-WH1000XM5-BLK',
        globalIdentifier: '027242923232',
        brandName: 'Sony',
        productCategoryId: 1,
        shortDescription: 'Noise canceling headphones',
        longDescription: 'Full details',
        keyFeatures: ['Feature 1'],
        images: ['https://cdn.example.com/img1.jpg'],
        productVideos: [],
        variantValue: 250,
        unitOfMeasure: 'g',
        price: 349.99,
        autoDiscountId: null,
        isReturnEligible: true,
        returnConditions: ['Condition 1'],
        isExchangeEligible: false,
        exchangeConditions: [],
      })
      .subscribe();
    const createReq = httpMock.expectOne(`${environment.apiBaseUrl}/product`);
    expect(createReq.request.method).toBe('POST');
    createReq.flush({ statusCode: 201, message: 'Successfully created', response: null });

    let fetched: unknown;
    service.getById(10).subscribe((res) => {
      fetched = res;
    });
    const getByIdReq = httpMock.expectOne(`${environment.apiBaseUrl}/product/10`);
    expect(getByIdReq.request.method).toBe('GET');
    getByIdReq.flush({
      statusCode: 200,
      message: 'OK',
      response: {
        productId: 10,
        supplierID: 1,
        productName: 'Sony WH-1000XM5',
        sku: 'SNY-WH1000XM5-BLK',
        globalIdentifier: '027242923232',
        brandName: 'Sony',
        productCategoryId: 1,
        shortDescription: 'Noise canceling headphones',
        longDescription: 'Full details',
        keyFeatures: ['Feature 1'],
        images: ['https://cdn.example.com/img1.jpg'],
        productVideos: [],
        variantValue: 250,
        unitOfMeasure: 'g',
        price: 349.99,
        autoDiscountId: null,
        isReturnEligible: true,
        returnConditions: ['Condition 1'],
        isExchangeEligible: false,
        exchangeConditions: [],
        isActive: true,
      },
    });
    expect((fetched as { id: number }).id).toBe(10);

    service
      .update(10, {
        supplierID: 1,
        productName: 'Sony WH-1000XM5 Updated',
        sku: 'SNY-WH1000XM5-BLK',
        globalIdentifier: '027242923232',
        brandName: 'Sony',
        productCategoryId: 1,
        shortDescription: 'Updated summary',
        longDescription: 'Updated details',
        keyFeatures: [],
        images: [],
        productVideos: [],
        variantValue: 250,
        unitOfMeasure: 'g',
        price: 329.99,
        autoDiscountId: null,
        isReturnEligible: false,
        returnConditions: [],
        isExchangeEligible: false,
        exchangeConditions: [],
        isActive: false,
      })
      .subscribe();
    const updateReq = httpMock.expectOne(`${environment.apiBaseUrl}/product/10`);
    expect(updateReq.request.method).toBe('PUT');
    updateReq.flush({ statusCode: 200, message: 'Updated', response: null });

    service.delete(10).subscribe();
    const deleteReq = httpMock.expectOne(`${environment.apiBaseUrl}/product/10`);
    expect(deleteReq.request.method).toBe('DELETE');
    deleteReq.flush({ statusCode: 200, message: 'Deleted', response: null });
  });
});
