import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PrimaryCategoryComponent } from './primary-category';

describe('PrimaryCategoryComponent', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PrimaryCategoryComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('loads categories on init and filters rows via search input', () => {
    const fixture = TestBed.createComponent(PrimaryCategoryComponent);
    fixture.detectChanges();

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
        {
          id: 2,
          name: 'Toy & Kids Play',
          slug: 'toys',
          description: 'Toys for children',
          isActive: false,
        },
      ],
    });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('tr.mat-mdc-row').length).toBe(2);

    const searchInput = fixture.nativeElement.querySelector('input[type="search"]') as HTMLInputElement;
    searchInput.value = 'toys';
    searchInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const filteredRows = fixture.nativeElement.querySelectorAll('tr.mat-mdc-row');
    expect(filteredRows.length).toBe(1);
    expect(filteredRows[0].textContent).toContain('Toy & Kids Play');
  });

  it('deletes a category after confirmation and refreshes the list', () => {
    const fixture = TestBed.createComponent(PrimaryCategoryComponent);
    const dialog = TestBed.inject(MatDialog);
    vi.spyOn(dialog, 'open').mockReturnValue({
      afterClosed: () => of(true),
    } as never);

    fixture.detectChanges();

    const initialReq = httpMock.expectOne(`${environment.apiBaseUrl}/primaryCategories`);
    initialReq.flush({
      statusCode: 200,
      message: 'OK',
      response: [
        {
          id: 9,
          name: 'Furnitures',
          slug: 'furnitures',
          description: 'Furnitures for home..',
          isActive: true,
        },
      ],
    });
    fixture.detectChanges();

    const deleteBtn = fixture.nativeElement.querySelector(
      'button[aria-label="Delete Furnitures"]',
    ) as HTMLButtonElement;
    deleteBtn.click();

    const deleteReq = httpMock.expectOne(`${environment.apiBaseUrl}/primaryCategories/9`);
    expect(deleteReq.request.method).toBe('DELETE');
    deleteReq.flush({ statusCode: 200, message: 'Deleted successfully', response: null });

    const refreshReq = httpMock.expectOne(`${environment.apiBaseUrl}/primaryCategories`);
    refreshReq.flush({ statusCode: 200, message: 'OK', response: [] });
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelectorAll('tr.mat-mdc-row:not(.mat-mdc-no-data-row)').length,
    ).toBe(0);
    expect(fixture.nativeElement.querySelector('.empty-cell')?.textContent).toContain(
      'No primary categories found.',
    );
  });
});
