import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { PrimaryCategoryComponent } from './primary-category';

describe('PrimaryCategoryComponent', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PrimaryCategoryComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('renders table rows and filters by search input', () => {
    const fixture = TestBed.createComponent(PrimaryCategoryComponent);
    fixture.detectChanges();

    const rows = fixture.nativeElement.querySelectorAll('tr.mat-mdc-row');
    expect(rows.length).toBe(3);

    const searchInput = fixture.nativeElement.querySelector('input[type="search"]') as HTMLInputElement;
    searchInput.value = 'FMCG';
    searchInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const filteredRows = fixture.nativeElement.querySelectorAll('tr.mat-mdc-row');
    expect(filteredRows.length).toBe(1);
    expect(filteredRows[0].textContent).toContain('FMCG & Staples');
  });

  it('syncs records from ApiService when Refresh is clicked', () => {
    const fixture = TestBed.createComponent(PrimaryCategoryComponent);
    fixture.detectChanges();

    const refreshBtn = fixture.nativeElement.querySelector('.refresh-btn') as HTMLButtonElement;
    refreshBtn.click();

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/primary-categories`);
    expect(req.request.method).toBe('GET');

    req.flush({
      message: 'OK',
      response: [
        { id: 10, code: 'CAT-NEW', name: 'Office Equipment', displayOrder: 1, isActive: true },
      ],
    });
    fixture.detectChanges();

    const rows = fixture.nativeElement.querySelectorAll('tr.mat-mdc-row');
    expect(rows.length).toBe(1);
    expect(rows[0].textContent).toContain('Office Equipment');
  });
});
