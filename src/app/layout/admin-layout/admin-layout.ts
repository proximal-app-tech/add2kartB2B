import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, computed, inject, linkedSignal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { map } from 'rxjs';
import {
  ADMIN_MODULES,
  ADMIN_NAV_GROUPS,
  AdminModuleConfig,
  AdminNavGroup,
} from '../../core/config/admin-modules.config';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';

@Component({
  selector: 'app-admin-layout',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatButtonModule,
    MatDividerModule,
    MatIconModule,
    MatListModule,
    MatSidenavModule,
    MatToolbarModule,
  ],
  templateUrl: './admin-layout.html',
  styleUrl: './admin-layout.css',
})
export class AdminLayoutComponent {
  private readonly breakpointObserver = inject(BreakpointObserver);
  private readonly authService = inject(AuthService);
  private readonly notification = inject(NotificationService);

  protected readonly isMobile = toSignal(
    this.breakpointObserver
      .observe('(max-width: 959.98px)')
      .pipe(map((state) => state.matches)),
    { initialValue: false },
  );

  protected readonly sidenavMode = computed(() => (this.isMobile() ? 'over' : 'side'));
  protected readonly sidenavOpened = linkedSignal(() => !this.isMobile());

  protected readonly userEmail = this.authService.userEmail;

  protected readonly navGroups: readonly {
    label: AdminNavGroup;
    items: readonly AdminModuleConfig[];
  }[] = ADMIN_NAV_GROUPS.map((group) => ({
    label: group,
    items: ADMIN_MODULES.filter((mod) => mod.group === group),
  }));

  protected toggleSidenav(): void {
    this.sidenavOpened.update((opened) => !opened);
  }

  protected onNavItemSelected(): void {
    if (this.isMobile()) {
      this.sidenavOpened.set(false);
    }
  }

  protected onLogout(): void {
    this.authService.logout(true);
    this.notification.showSuccess('Signed out successfully.');
  }
}
