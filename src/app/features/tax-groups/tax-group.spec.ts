import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { environment } from '../../../environments/environment';
import { TaxGroupComponent } from './tax-group';

describe('TaxGroupComponent', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TaxGroupComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('loads tax groups and filters via search input', () => {
    const fixture = TestBed.createComponent(TaxGroupComponent);
    fixture.detectChanges();

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/taxGroup`);
    req.flush({
      statusCode: 200,
      message: 'OK',
      response: [
        { id: 1, taxCode: 'GST18', taxName: 'GST 18%', isActive: true },
        { id: 2, taxCode: 'GST5', taxName: 'GST 5%', isActive: false },
      ],
    });
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelectorAll('tr.mat-mdc-row:not(.mat-mdc-no-data-row)').length,
    ).toBe(2);

    const searchInput = fixture.nativeElement.querySelector('input[type="search"]') as HTMLInputElement;
    searchInput.value = 'GST18';
    searchInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const filteredRows = fixture.nativeElement.querySelectorAll(
      'tr.mat-mdc-row:not(.mat-mdc-no-data-row)',
    );
    expect(filteredRows.length).toBe(1);
    expect(filteredRows[0].textContent).toContain('GST 18%');
  });

  it('deletes a tax group after confirmation and refreshes the list', () => {
    const fixture = TestBed.createComponent(TaxGroupComponent);
    const dialog = TestBed.inject(MatDialog);
    vi.spyOn(dialog, 'open').mockReturnValue({
      afterClosed: () => of(true),
    } as never);

    fixture.detectChanges();

    httpMock.expectOne(`${environment.apiBaseUrl}/taxGroup`).flush({
      statusCode: 200,
      message: 'OK',
      response: [{ id: 1, taxCode: 'GST18', taxName: 'GST 18%', isActive: true }],
    });
    fixture.detectChanges();

    const deleteBtn = fixture.nativeElement.querySelector(
      'button[aria-label="Delete GST 18%"]',
    ) as HTMLButtonElement;
    deleteBtn.click();

    const deleteReq = httpMock.expectOne(`${environment.apiBaseUrl}/taxGroup/1`);
    expect(deleteReq.request.method).toBe('DELETE');
    deleteReq.flush({ statusCode: 200, message: 'Deleted', response: null });

    httpMock
      .expectOne(`${environment.apiBaseUrl}/taxGroup`)
      .flush({ statusCode: 200, message: 'OK', response: [] });
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelectorAll('tr.mat-mdc-row:not(.mat-mdc-no-data-row)').length,
    ).toBe(0);
  });
});
