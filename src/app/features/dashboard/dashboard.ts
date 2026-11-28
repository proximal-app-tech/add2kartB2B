import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { ADMIN_MODULES } from '../../core/config/admin-modules.config';
import { AuthService } from '../../core/services/auth.service';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header';

@Component({
  selector: 'app-dashboard',
  imports: [DatePipe, RouterLink, MatCardModule, MatIconModule, PageHeaderComponent],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class DashboardComponent {
  private readonly authService = inject(AuthService);

  protected readonly modules = ADMIN_MODULES;
  protected readonly userEmail = this.authService.userEmail;
  protected readonly tokenExpiresAt = computed<Date | null>(() => {
    const exp = this.authService.userClaims()?.exp;
    return typeof exp === 'number' ? new Date(exp * 1000) : null;
  });
}
