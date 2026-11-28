import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ADMIN_MODULES } from '../../core/config/admin-modules.config';
import { AuthService } from '../../core/services/auth.service';
import { AdminLayoutComponent } from './admin-layout';

describe('AdminLayoutComponent', () => {
  let authService: AuthService;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [AdminLayoutComponent],
      providers: [provideRouter([]), provideHttpClient()],
    }).compileComponents();

    authService = TestBed.inject(AuthService);
  });

  it('renders navigation links for dashboard and all 8 modules', () => {
    const fixture = TestBed.createComponent(AdminLayoutComponent);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const navLinks = Array.from(compiled.querySelectorAll('a[mat-list-item]'));
    expect(navLinks.length).toBe(ADMIN_MODULES.length + 1);
  });

  it('calls AuthService.logout when logout button is clicked', () => {
    const logoutSpy = vi.spyOn(authService, 'logout').mockImplementation(() => undefined);
    const fixture = TestBed.createComponent(AdminLayoutComponent);
    fixture.detectChanges();

    const logoutBtn = fixture.nativeElement.querySelector('.logout-btn') as HTMLButtonElement;
    logoutBtn.click();

    expect(logoutSpy).toHaveBeenCalledWith(true);
  });
});
