import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ADMIN_MODULES } from '../../core/config/admin-modules.config';
import { DashboardComponent } from './dashboard';

describe('DashboardComponent', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [provideRouter([]), provideHttpClient()],
    }).compileComponents();
  });

  it('renders quick-navigation module cards for all 8 modules', () => {
    const fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();

    const cards = fixture.nativeElement.querySelectorAll('.module-card-link');
    expect(cards.length).toBe(ADMIN_MODULES.length);
  });
});
