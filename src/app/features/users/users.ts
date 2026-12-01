import { DatePipe } from '@angular/common';
import { DestroyRef, Component, OnInit, effect, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header';
import {
  ChangePasswordDialogComponent,
  ChangePasswordDialogData,
} from './change-password-dialog/change-password-dialog';
import { RegisterUserDialogComponent } from './register-user-dialog/register-user-dialog';
import { AdminUser } from './user.model';
import { UserService } from './user.service';

@Component({
  selector: 'app-users',
  imports: [
    DatePipe,
    PageHeaderComponent,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatPaginatorModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
    MatSortModule,
    MatTableModule,
    MatTooltipModule,
  ],
  templateUrl: './users.html',
  styleUrl: './users.css',
})
export class UsersComponent implements OnInit {
  private readonly userService = inject(UserService);
  private readonly authService = inject(AuthService);
  private readonly dialog = inject(MatDialog);
  private readonly notification = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  private readonly paginator = viewChild(MatPaginator);
  private readonly sort = viewChild(MatSort);

  protected readonly displayedColumns: readonly string[] = [
    'userName',
    'isActive',
    'createdAt',
    'actions',
  ];

  protected readonly currentUserEmail = this.authService.userEmail;
  protected readonly dataSource = new MatTableDataSource<AdminUser>([]);
  protected readonly isLoading = signal(false);
  protected readonly hasLoadedOnce = signal(false);
  protected readonly filterText = signal('');

  constructor() {
    this.dataSource.sortingDataAccessor = (item, property) => {
      if (property === 'createdAt') {
        const parsed = item.createdAt ? Date.parse(item.createdAt) : 0;
        return Number.isNaN(parsed) ? 0 : parsed;
      }
      if (property === 'isActive') {
        return item.isActive === undefined ? -1 : item.isActive ? 1 : 0;
      }
      const value = item[property as keyof AdminUser];
      return typeof value === 'string' ? value.toLowerCase() : Number(value ?? 0);
    };

    this.dataSource.filterPredicate = (item, filter) => {
      const normalized = filter.trim().toLowerCase();
      return (
        item.userName.toLowerCase().includes(normalized) ||
        (item.email ?? '').toLowerCase().includes(normalized)
      );
    };

    effect(() => {
      const paginatorInstance = this.paginator();
      if (paginatorInstance && this.dataSource.paginator !== paginatorInstance) {
        this.dataSource.paginator = paginatorInstance;
      }

      const sortInstance = this.sort();
      if (sortInstance && this.dataSource.sort !== sortInstance) {
        this.dataSource.sort = sortInstance;
      }
    });

    effect(() => {
      this.dataSource.filter = this.filterText().trim().toLowerCase();
      this.dataSource.paginator?.firstPage();
    });
  }

  ngOnInit(): void {
    this.loadUsers();
  }

  protected loadUsers(): void {
    this.isLoading.set(true);
    this.userService
      .getAll()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.isLoading.set(false);
          this.hasLoadedOnce.set(true);
        }),
      )
      .subscribe({
        next: (users) => {
          this.dataSource.data = users;
        },
        error: (err: unknown) => {
          const message =
            err instanceof Error && err.message ? err.message : 'Failed to load users.';
          this.notification.showError(message);
        },
      });
  }

  protected isCurrentUser(user: AdminUser): boolean {
    const activeEmail = this.currentUserEmail()?.trim().toLowerCase();
    if (!activeEmail) {
      return false;
    }
    return (
      user.userName.trim().toLowerCase() === activeEmail ||
      (user.email ?? '').trim().toLowerCase() === activeEmail
    );
  }

  protected showSecondaryEmail(user: AdminUser): boolean {
    return (
      Boolean(user.email?.trim()) &&
      user.email?.trim().toLowerCase() !== user.userName.trim().toLowerCase()
    );
  }

  protected onFilterInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.filterText.set(value);
  }

  protected clearFilter(): void {
    this.filterText.set('');
  }

  protected openRegisterDialog(): void {
    const dialogRef = this.dialog.open<RegisterUserDialogComponent, undefined, boolean>(
      RegisterUserDialogComponent,
      {
        width: '480px',
        maxWidth: '95vw',
        disableClose: true,
      },
    );

    dialogRef
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((registered) => {
        if (registered) {
          void this.router.navigate(['/users']);
          this.loadUsers();
        }
      });
  }

  protected openChangePasswordDialog(userName?: string): void {
    const dialogRef = this.dialog.open<
      ChangePasswordDialogComponent,
      ChangePasswordDialogData,
      boolean
    >(ChangePasswordDialogComponent, {
      width: '480px',
      maxWidth: '95vw',
      disableClose: true,
      data: { userName: userName ?? this.currentUserEmail() ?? '' },
    });

    dialogRef
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((updated) => {
        if (updated) {
          this.loadUsers();
        }
      });
  }
}
