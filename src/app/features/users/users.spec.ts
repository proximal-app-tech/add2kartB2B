import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/services/auth.service';
import { ChangePasswordDialogComponent } from './change-password-dialog/change-password-dialog';
import { UsersComponent } from './users';

describe('UsersComponent', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UsersComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: {
            userEmail: signal('sannila1527@gmail.com'),
          },
        },
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('renders users with You chip, filters by search, and omits any Delete button', () => {
    const fixture = TestBed.createComponent(UsersComponent);
    fixture.detectChanges();

    httpMock.expectOne(`${environment.apiBaseUrl}/auth/users`).flush({
      statusCode: 200,
      message: 'OK',
      response: [
        {
          id: 1,
          userName: 'sannila1527@gmail.com',
          isActive: true,
          createdAt: '2026-11-01T00:00:00Z',
        },
        {
          id: 2,
          userName: 'ops@add2kart.example',
          isActive: false,
          createdAt: '2026-11-05T00:00:00Z',
        },
      ],
    });
    fixture.detectChanges();

    const rows = fixture.nativeElement.querySelectorAll('tr.mat-mdc-row:not(.mat-mdc-no-data-row)');
    expect(rows.length).toBe(2);
    expect(rows[0].textContent).toContain('You');
    expect(fixture.nativeElement.querySelector('button[aria-label*="Delete"]')).toBeNull();

    const searchInput = fixture.nativeElement.querySelector('input[type="search"]') as HTMLInputElement;
    searchInput.value = 'ops@';
    searchInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const filteredRows = fixture.nativeElement.querySelectorAll(
      'tr.mat-mdc-row:not(.mat-mdc-no-data-row)',
    );
    expect(filteredRows.length).toBe(1);
    expect(filteredRows[0].textContent).toContain('ops@add2kart.example');
  });

  it('opens Change My Password dialog pre-filled with logged-in user email', () => {
    const fixture = TestBed.createComponent(UsersComponent);
    const dialog = TestBed.inject(MatDialog);
    const openSpy = vi.spyOn(dialog, 'open').mockReturnValue({
      afterClosed: () => of(false),
    } as never);

    fixture.detectChanges();
    httpMock.expectOne(`${environment.apiBaseUrl}/auth/users`).flush({
      statusCode: 200,
      message: 'OK',
      response: [],
    });
    fixture.detectChanges();

    const changeMyPwdBtn = fixture.nativeElement.querySelector(
      '.change-my-password-btn',
    ) as HTMLButtonElement;
    changeMyPwdBtn.click();

    expect(openSpy).toHaveBeenCalledWith(
      ChangePasswordDialogComponent,
      expect.objectContaining({
        data: { userName: 'sannila1527@gmail.com' },
      }),
    );
  });
});
