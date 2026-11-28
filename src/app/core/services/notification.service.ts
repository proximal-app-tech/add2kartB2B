import { Service, inject } from '@angular/core';
import { MatSnackBar, MatSnackBarConfig } from '@angular/material/snack-bar';

@Service()
export class NotificationService {
  private readonly snackBar = inject(MatSnackBar);

  private readonly baseConfig: MatSnackBarConfig = {
    horizontalPosition: 'end',
    verticalPosition: 'top',
  };

  showSuccess(message: string, action = 'Close'): void {
    this.snackBar.open(message, action, {
      ...this.baseConfig,
      duration: 4000,
      panelClass: ['snackbar-success'],
    });
  }

  showError(message: string, action = 'Dismiss'): void {
    this.snackBar.open(message, action, {
      ...this.baseConfig,
      duration: 5000,
      panelClass: ['snackbar-error'],
    });
  }
}
