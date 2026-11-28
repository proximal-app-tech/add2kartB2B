import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ProductCategoryComponent } from './product-category';

describe('ProductCategoryComponent', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProductCategoryComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('resolves full taxonomy path and supports cascading Primary -> Subcategory filtering', () => {
    const fixture = TestBed.createComponent(ProductCategoryComponent);
    fixture.detectChanges();

    httpMock.expectOne(`${environment.apiBaseUrl}/primaryCategories`).flush({
      statusCode: 200,
      message: 'OK',
      response: [
        { id: 1, name: 'Electronics', slug: 'electronics', description: '', isActive: true },
        { id: 2, name: 'Toys', slug: 'toys', description: '', isActive: true },
      ],
    });

    httpMock.expectOne(`${environment.apiBaseUrl}/subcategories`).flush({
      statusCode: 200,
      message: 'OK',
      response: [
        { id: 5, primaryCategoryId: 1, name: 'Mobile', slug: 'mobile', description: '', isActive: true },
        { id: 6, primaryCategoryId: 2, name: 'Remote Toys', slug: 'remote-toys', description: '', isActive: true },
      ],
    });

    httpMock.expectOne(`${environment.apiBaseUrl}/ProductCategories`).flush({
      statusCode: 200,
      message: 'OK',
      response: [
        {
          id: 100,
          subcategoryId: 5,
          name: 'USB-C Chargers',
          slug: 'usbc-chargers',
          description: 'Fast charging',
          isActive: true,
        },
        {
          id: 101,
          subcategoryId: 6,
          name: 'Remote Cars',
          slug: 'remote-cars',
          description: 'RC vehicles',
          isActive: true,
        },
      ],
    });
    fixture.detectChanges();

    const rows = fixture.nativeElement.querySelectorAll('tr.mat-mdc-row:not(.mat-mdc-no-data-row)');
    expect(rows.length).toBe(2);
    expect(rows[1].textContent).toContain('Toys');
    expect(rows[1].textContent).toContain('Remote Toys');

    const component = fixture.componentInstance as unknown as {
      onPrimaryCategoryFilterChange: (id: string) => void;
      filteredSubcategoryOptions: () => { id: number }[];
    };
    component.onPrimaryCategoryFilterChange('2');
    fixture.detectChanges();

    expect(component.filteredSubcategoryOptions().map((s) => s.id)).toEqual([6]);
    const filteredRows = fixture.nativeElement.querySelectorAll(
      'tr.mat-mdc-row:not(.mat-mdc-no-data-row)',
    );
    expect(filteredRows.length).toBe(1);
    expect(filteredRows[0].textContent).toContain('Remote Cars');
  });

  it('deletes a product category after confirmation and refreshes list', () => {
    const fixture = TestBed.createComponent(ProductCategoryComponent);
    const dialog = TestBed.inject(MatDialog);
    vi.spyOn(dialog, 'open').mockReturnValue({
      afterClosed: () => of(true),
    } as never);

    fixture.detectChanges();

    httpMock
      .expectOne(`${environment.apiBaseUrl}/primaryCategories`)
      .flush({ statusCode: 200, message: 'OK', response: [] });
    httpMock
      .expectOne(`${environment.apiBaseUrl}/subcategories`)
      .flush({ statusCode: 200, message: 'OK', response: [] });
    httpMock.expectOne(`${environment.apiBaseUrl}/ProductCategories`).flush({
      statusCode: 200,
      message: 'OK',
      response: [
        {
          id: 101,
          subcategoryId: 6,
          subcategoryName: 'Remote Toys',
          primaryCategoryName: 'Toys',
          name: 'Remote Cars',
          slug: 'remote-cars',
          description: 'RC vehicles',
          isActive: true,
        },
      ],
    });
    fixture.detectChanges();

    const deleteBtn = fixture.nativeElement.querySelector(
      'button[aria-label="Delete Remote Cars"]',
    ) as HTMLButtonElement;
    deleteBtn.click();

    const deleteReq = httpMock.expectOne(`${environment.apiBaseUrl}/ProductCategories/101`);
    expect(deleteReq.request.method).toBe('DELETE');
    deleteReq.flush({ statusCode: 200, message: 'Deleted', response: null });

    httpMock
      .expectOne(`${environment.apiBaseUrl}/primaryCategories`)
      .flush({ statusCode: 200, message: 'OK', response: [] });
    httpMock
      .expectOne(`${environment.apiBaseUrl}/subcategories`)
      .flush({ statusCode: 200, message: 'OK', response: [] });
    httpMock
      .expectOne(`${environment.apiBaseUrl}/ProductCategories`)
      .flush({ statusCode: 200, message: 'OK', response: [] });
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelectorAll('tr.mat-mdc-row:not(.mat-mdc-no-data-row)').length,
    ).toBe(0);
  });
});
