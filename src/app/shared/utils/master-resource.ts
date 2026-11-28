import { DestroyRef, Signal, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { ApiResponse } from '../../core/models/api-response.model';
import { ApiService } from '../../core/services/api.service';
import { NotificationService } from '../../core/services/notification.service';

export interface MasterResourceState<T> {
  readonly rows: Signal<readonly T[]>;
  readonly isLoading: Signal<boolean>;
  refresh: () => void;
}

export function createMasterResourceState<T>(
  endpoint: string,
  initialRows: readonly T[] = [],
): MasterResourceState<T> {
  const api = inject(ApiService);
  const notification = inject(NotificationService);
  const destroyRef = inject(DestroyRef);

  const rows = signal<readonly T[]>(initialRows);
  const isLoading = signal(false);

  const refresh = (): void => {
    if (isLoading()) {
      return;
    }

    isLoading.set(true);
    api
      .get<ApiResponse<T[]> | T[]>(endpoint)
      .pipe(
        takeUntilDestroyed(destroyRef),
        finalize(() => isLoading.set(false)),
      )
      .subscribe({
        next: (result) => {
          const items = Array.isArray(result) ? result : result?.response;
          if (Array.isArray(items)) {
            rows.set(items);
          }
          notification.showSuccess('Records synchronized from server.');
        },
        error: (err: unknown) => {
          const message =
            err instanceof Error && err.message
              ? err.message
              : `Failed to load records from ${endpoint}.`;
          notification.showError(message);
        },
      });
  };

  return {
    rows: rows.asReadonly(),
    isLoading: isLoading.asReadonly(),
    refresh,
  };
}
