import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatToolbarModule } from '@angular/material/toolbar';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';

@Component({
  selector: 'app-dashboard',
  imports: [DatePipe, MatButtonModule, MatCardModule, MatIconModule, MatToolbarModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class DashboardComponent {
  private readonly authService = inject(AuthService);
  private readonly notification = inject(NotificationService);

  protected readonly userEmail = this.authService.userEmail;
  protected readonly tokenExpiresAt = computed<Date | null>(() => {
    const exp = this.authService.userClaims()?.exp;
    return typeof exp === 'number' ? new Date(exp * 1000) : null;
  });

  protected onLogout(): void {
    this.authService.logout(true);
    this.notification.showSuccess('Signed out successfully.');
  }
}
