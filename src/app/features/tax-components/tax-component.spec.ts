import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { environment } from '../../../environments/environment';
import { TaxComponentComponent } from './tax-component';

describe('TaxComponentComponent', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TaxComponentComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('sorts by taxGroupId then sortOrder, resolves taxGroup label, and supports Tax Group filter', () => {
    const fixture = TestBed.createComponent(TaxComponentComponent);
    fixture.detectChanges();

    httpMock.expectOne(`${environment.apiBaseUrl}/taxGroup`).flush({
      statusCode: 200,
      message: 'OK',
      response: [
        { id: 1, taxCode: 'GST18', taxName: 'GST 18%', isActive: true },
        { id: 2, taxCode: 'GST5', taxName: 'GST 5%', isActive: true },
      ],
    });

    httpMock.expectOne(`${environment.apiBaseUrl}/taxComponent`).flush({
      statusCode: 200,
      message: 'OK',
      response: [
        { id: 3, taxGroupId: 2, componentCode: 'cgst2.5', componentName: 'CGST', ratePercent: 2.5, sortOrder: 1 },
        { id: 2, taxGroupId: 1, componentCode: 'sgst9', componentName: 'SGST', ratePercent: 9, sortOrder: 2 },
        { id: 1, taxGroupId: 1, componentCode: 'cgst9', componentName: 'CGST', ratePercent: 9, sortOrder: 1 },
      ],
    });
    fixture.detectChanges();

    const rows = fixture.nativeElement.querySelectorAll('tr.mat-mdc-row:not(.mat-mdc-no-data-row)');
    expect(rows.length).toBe(3);
    expect(rows[0].textContent).toContain('cgst9');
    expect(rows[0].textContent).toContain('GST 18% (GST18)');
    expect(rows[1].textContent).toContain('sgst9');
    expect(rows[2].textContent).toContain('cgst2.5');

    const component = fixture.componentInstance as unknown as {
      onTaxGroupFilterChange: (id: string) => void;
    };
    component.onTaxGroupFilterChange('2');
    fixture.detectChanges();

    const filteredRows = fixture.nativeElement.querySelectorAll(
      'tr.mat-mdc-row:not(.mat-mdc-no-data-row)',
    );
    expect(filteredRows.length).toBe(1);
    expect(filteredRows[0].textContent).toContain('cgst2.5');
  });

  it('deletes a tax component after confirmation and refreshes list', () => {
    const fixture = TestBed.createComponent(TaxComponentComponent);
    const dialog = TestBed.inject(MatDialog);
    vi.spyOn(dialog, 'open').mockReturnValue({
      afterClosed: () => of(true),
    } as never);

    fixture.detectChanges();

    httpMock
      .expectOne(`${environment.apiBaseUrl}/taxGroup`)
      .flush({ statusCode: 200, message: 'OK', response: [] });
    httpMock.expectOne(`${environment.apiBaseUrl}/taxComponent`).flush({
      statusCode: 200,
      message: 'OK',
      response: [
        {
          id: 5,
          taxGroupId: 1,
          taxGroupName: 'GST 18%',
          componentCode: 'cgst9',
          componentName: 'CGST',
          ratePercent: 9,
          sortOrder: 1,
        },
      ],
    });
    fixture.detectChanges();

    const deleteBtn = fixture.nativeElement.querySelector(
      'button[aria-label="Delete CGST"]',
    ) as HTMLButtonElement;
    deleteBtn.click();

    const deleteReq = httpMock.expectOne(`${environment.apiBaseUrl}/taxComponent/5`);
    expect(deleteReq.request.method).toBe('DELETE');
    deleteReq.flush({ statusCode: 200, message: 'Deleted', response: null });

    httpMock
      .expectOne(`${environment.apiBaseUrl}/taxGroup`)
      .flush({ statusCode: 200, message: 'OK', response: [] });
    httpMock
      .expectOne(`${environment.apiBaseUrl}/taxComponent`)
      .flush({ statusCode: 200, message: 'OK', response: [] });
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelectorAll('tr.mat-mdc-row:not(.mat-mdc-no-data-row)').length,
    ).toBe(0);
  });
});
