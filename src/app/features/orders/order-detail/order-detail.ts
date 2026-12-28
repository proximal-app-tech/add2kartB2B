import { CurrencyPipe, DatePipe } from '@angular/common';
import { DestroyRef, Component, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { NotificationService } from '../../../core/services/notification.service';
import { Order, getOrderStatusTone, getPaymentStatusTone } from '../order.model';
import { OrderService } from '../order.service';

@Component({
  selector: 'app-order-detail',
  imports: [
    CurrencyPipe,
    DatePipe,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatDividerModule,
    MatIconModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
    MatTableModule,
    MatTooltipModule,
  ],
  templateUrl: './order-detail.html',
  styleUrl: './order-detail.css',
})
export class OrderDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly orderService = inject(OrderService);
  private readonly notification = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly preloadedOrder: Order | null = this.readPreloadedOrder();

  protected readonly orderId = signal<string>('');
  protected readonly order = signal<Order | null>(null);
  protected readonly isLoading = signal(false);
  protected readonly hasLoadedOnce = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly itemColumns: readonly string[] = [
    'product',
    'quantity',
    'unitPrice',
    'discountAmount',
    'tax',
    'lineTotal',
  ];

  protected readonly paymentColumns: readonly string[] = [
    'paymentId',
    'method',
    'transaction',
    'transactionStatus',
    'amountPaid',
    'paidAt',
  ];

  protected readonly currencyCode = computed(() => this.order()?.currencyCode || 'INR');

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const id = (params.get('id') ?? '').trim();
      this.orderId.set(id);

      if (!id) {
        this.order.set(null);
        this.errorMessage.set('Order ID is missing from the URL.');
        this.hasLoadedOnce.set(true);
        return;
      }

      if (this.preloadedOrder && String(this.preloadedOrder.orderId) === id && !this.hasLoadedOnce()) {
        this.order.set(this.preloadedOrder);
        this.errorMessage.set(null);
        this.hasLoadedOnce.set(true);
        return;
      }

      this.loadOrder(id);
    });
  }

  protected loadOrder(id = this.orderId()): void {
    if (!id) {
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.orderService
      .getById(id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.isLoading.set(false);
          this.hasLoadedOnce.set(true);
        }),
      )
      .subscribe({
        next: (order) => {
          this.order.set(order);
        },
        error: (err: unknown) => {
          const message =
            err instanceof Error && err.message ? err.message : 'Failed to load order details.';
          this.errorMessage.set(message);
          this.order.set(null);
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

  private readPreloadedOrder(): Order | null {
    const state = this.router.currentNavigation()?.extras?.state as { order?: unknown } | undefined;
    const candidate = state?.order;
    if (
      candidate &&
      typeof candidate === 'object' &&
      'orderId' in candidate &&
      'orderNumber' in candidate
    ) {
      return candidate as Order;
    }
    return null;
  }
}
