import { CurrencyPipe, DatePipe } from '@angular/common';
import { DestroyRef, Component, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { NotificationService } from '../../core/services/notification.service';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header';
import {
  ORDER_PAGE_SIZE_OPTIONS,
  ORDER_STATUS_OPTIONS,
  Order,
  getOrderStatusTone,
  getPaymentStatusTone,
} from './order.model';
import { OrderService } from './order.service';

export type OrderLookupMode = 'orderNumber' | 'orderId';

@Component({
  selector: 'app-orders',
  imports: [
    CurrencyPipe,
    DatePipe,
    RouterLink,
    PageHeaderComponent,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatPaginatorModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    MatTableModule,
    MatTooltipModule,
  ],
  templateUrl: './orders.html',
  styleUrl: './orders.css',
})
export class OrdersComponent implements OnInit {
  private readonly orderService = inject(OrderService);
  private readonly notification = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly statusOptions = ORDER_STATUS_OPTIONS;
  protected readonly pageSizeOptions = ORDER_PAGE_SIZE_OPTIONS;
  protected readonly displayedColumns: readonly string[] = [
    'orderNumber',
    'customer',
    'orderStatus',
    'paymentStatus',
    'itemCount',
    'grandTotal',
    'createdAt',
    'actions',
  ];

  protected readonly orders = signal<readonly Order[]>([]);
  protected readonly pageNumber = signal(1);
  protected readonly pageSize = signal(20);
  protected readonly totalCount = signal(0);
  protected readonly hasExactTotal = signal(true);
  protected readonly selectedStatus = signal<string>('ALL');

  protected readonly isLoading = signal(false);
  protected readonly hasLoadedOnce = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly lookupMode = signal<OrderLookupMode>('orderNumber');
  protected readonly lookupQuery = signal('');
  protected readonly isLookingUp = signal(false);

  protected readonly canGoNextPage = computed(() => this.orders().length >= this.pageSize());
  protected readonly lookupPlaceholder = computed(() =>
    this.lookupMode() === 'orderNumber' ? 'e.g. ORD-2026-0001' : 'e.g. 1024',
  );

  ngOnInit(): void {
    this.loadOrders();
  }

  protected loadOrders(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    const status = this.selectedStatus() === 'ALL' ? undefined : this.selectedStatus();
    this.orderService
      .getOrders({
        pageNumber: this.pageNumber(),
        pageSize: this.pageSize(),
        status,
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.isLoading.set(false);
          this.hasLoadedOnce.set(true);
        }),
      )
      .subscribe({
        next: (result) => {
          this.orders.set(result.items);
          this.totalCount.set(result.totalCount);
          this.pageNumber.set(result.pageNumber);
          this.pageSize.set(result.pageSize);
          this.hasExactTotal.set(result.hasExactTotal);
        },
        error: (err: unknown) => {
          const message =
            err instanceof Error && err.message ? err.message : 'Failed to load orders.';
          this.errorMessage.set(message);
          this.orders.set([]);
          this.notification.showError(message);
        },
      });
  }

  protected onStatusChange(status: string): void {
    this.selectedStatus.set(status);
    this.pageNumber.set(1);
    this.loadOrders();
  }

  protected onPageChange(event: PageEvent): void {
    this.pageNumber.set(event.pageIndex + 1);
    this.pageSize.set(event.pageSize);
    this.loadOrders();
  }

  protected onPageSizeSelect(newSize: number): void {
    this.pageSize.set(newSize);
    this.pageNumber.set(1);
    this.loadOrders();
  }

  protected goToPreviousPage(): void {
    if (this.pageNumber() <= 1) {
      return;
    }
    this.pageNumber.update((page) => page - 1);
    this.loadOrders();
  }

  protected goToNextPage(): void {
    if (!this.canGoNextPage()) {
      return;
    }
    this.pageNumber.update((page) => page + 1);
    this.loadOrders();
  }

  protected onLookupModeChange(mode: OrderLookupMode): void {
    this.lookupMode.set(mode);
  }

  protected onLookupInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.lookupQuery.set(value);
  }

  protected clearLookup(): void {
    this.lookupQuery.set('');
  }

  protected onLookupSubmit(event: Event): void {
    event.preventDefault();
    const query = this.lookupQuery().trim();
    if (!query) {
      return;
    }

    if (this.lookupMode() === 'orderId') {
      const parsedId = Number(query);
      if (!Number.isInteger(parsedId) || parsedId <= 0) {
        this.notification.showError('Enter a valid positive numeric Order ID.');
        return;
      }

      this.isLookingUp.set(true);
      this.orderService
        .getById(parsedId)
        .pipe(
          takeUntilDestroyed(this.destroyRef),
          finalize(() => this.isLookingUp.set(false)),
        )
        .subscribe({
          next: (order) => {
            void this.router.navigate(['/orders', order.orderId || parsedId], {
              state: { order },
            });
          },
          error: (err: unknown) => {
            const message =
              err instanceof Error && err.message
                ? err.message
                : `Order #${parsedId} was not found.`;
            this.notification.showError(message);
          },
        });
      return;
    }

    this.isLookingUp.set(true);
    this.orderService
      .getByOrderNumber(query)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLookingUp.set(false)),
      )
      .subscribe({
        next: (order) => {
          void this.router.navigate(['/orders', order.orderId], {
            state: { order },
          });
        },
        error: (err: unknown) => {
          const message =
            err instanceof Error && err.message
              ? err.message
              : `Order "${query}" was not found.`;
          this.notification.showError(message);
        },
      });
  }

  protected getOrderStatusClass(status: string): string {
    return `status-chip status-chip-${getOrderStatusTone(status)}`;
  }

  protected getPaymentStatusClass(status: string): string {
    return `status-chip status-chip-${getPaymentStatusTone(status)}`;
  }

  protected formatLocation(order: Order): string {
    const parts = [order.shippingCity, order.shippingState].filter((p) => p.length > 0);
    return parts.join(', ');
  }
}
