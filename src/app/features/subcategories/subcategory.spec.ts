import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { environment } from '../../../environments/environment';
import { SubcategoryComponent } from './subcategory';

describe('SubcategoryComponent', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SubcategoryComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('resolves primaryCategoryName from primaryCategories and supports text + category filters', () => {
    const fixture = TestBed.createComponent(SubcategoryComponent);
    fixture.detectChanges();

    const catReq = httpMock.expectOne(`${environment.apiBaseUrl}/primaryCategories`);
    const subReq = httpMock.expectOne(`${environment.apiBaseUrl}/subcategories`);

    catReq.flush({
      statusCode: 200,
      message: 'OK',
      response: [
        { id: 1, name: 'Electronics', slug: 'electronics', description: '', isActive: true },
        { id: 2, name: 'Toys', slug: 'toys', description: '', isActive: true },
      ],
    });

    subReq.flush({
      statusCode: 200,
      message: 'OK',
      response: [
        {
          id: 10,
          primaryCategoryId: 1,
          name: 'Chargers',
          slug: 'chargers',
          description: 'USB-C chargers',
          isActive: true,
        },
        {
          id: 11,
          primaryCategoryId: 2,
          name: 'Remote Toys',
          slug: 'remote-toys',
          description: 'RC cars',
          isActive: true,
        },
      ],
    });
    fixture.detectChanges();

    const rows = fixture.nativeElement.querySelectorAll('tr.mat-mdc-row:not(.mat-mdc-no-data-row)');
    expect(rows.length).toBe(2);
    expect(rows[0].textContent).toContain('Electronics');

    const component = fixture.componentInstance as unknown as {
      onCategoryFilterChange: (id: string) => void;
    };
    component.onCategoryFilterChange('2');
    fixture.detectChanges();

    const filteredByCat = fixture.nativeElement.querySelectorAll(
      'tr.mat-mdc-row:not(.mat-mdc-no-data-row)',
    );
    expect(filteredByCat.length).toBe(1);
    expect(filteredByCat[0].textContent).toContain('Remote Toys');
  });

  it('deletes a subcategory after confirmation and reloads data', () => {
    const fixture = TestBed.createComponent(SubcategoryComponent);
    const dialog = TestBed.inject(MatDialog);
    vi.spyOn(dialog, 'open').mockReturnValue({
      afterClosed: () => of(true),
    } as never);

    fixture.detectChanges();

    httpMock
      .expectOne(`${environment.apiBaseUrl}/primaryCategories`)
      .flush({ statusCode: 200, message: 'OK', response: [] });
    httpMock.expectOne(`${environment.apiBaseUrl}/subcategories`).flush({
      statusCode: 200,
      message: 'OK',
      response: [
        {
          id: 11,
          primaryCategoryId: 2,
          primaryCategoryName: 'Toys',
          name: 'Remote Toys',
          slug: 'remote-toys',
          description: 'RC cars',
          isActive: true,
        },
      ],
    });
    fixture.detectChanges();

    const deleteBtn = fixture.nativeElement.querySelector(
      'button[aria-label="Delete Remote Toys"]',
    ) as HTMLButtonElement;
    deleteBtn.click();

    const deleteReq = httpMock.expectOne(`${environment.apiBaseUrl}/subcategories/11`);
    expect(deleteReq.request.method).toBe('DELETE');
    deleteReq.flush({ statusCode: 200, message: 'Deleted', response: null });

    httpMock
      .expectOne(`${environment.apiBaseUrl}/primaryCategories`)
      .flush({ statusCode: 200, message: 'OK', response: [] });
    httpMock
      .expectOne(`${environment.apiBaseUrl}/subcategories`)
      .flush({ statusCode: 200, message: 'OK', response: [] });
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelectorAll('tr.mat-mdc-row:not(.mat-mdc-no-data-row)').length,
    ).toBe(0);
  });
});
