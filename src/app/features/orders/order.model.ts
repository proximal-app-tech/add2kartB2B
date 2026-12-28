export interface OrderItem {
  orderItemId: number;
  orderId: number;
  productId: number;
  sku: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  discountAmount: number;
  isIgstApplied: boolean;
  iGstAmount: number;
  cGstAmount: number;
  sGstAmount: number;
  taxAmount: number;
  lineTotal: number;
  createdAt: string;
  updatedAt: string;
}

export interface OrderPaymentDetail {
  paymentId: number;
  orderId: number;
  paymentMethod: string;
  paymentGateway: string;
  gatewayTransactionId: string;
  razorpayOrderId: string | null;
  amountPaid: number;
  transactionStatus: string;
  paidAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface Order {
  orderId: number;
  orderNumber: string;
  customerId: number;
  shippingFullName: string;
  shippingPhone: string;
  shippingAddressLine1: string;
  shippingCity: string;
  shippingState: string;
  shippingPostalCode: string;
  gstIn: string | null;
  subTotal: number;
  discountTotal: number;
  isIgstApplied: boolean;
  iGstAmount: number;
  cGstAmount: number;
  sGstAmount: number;
  taxTotal: number;
  shippingTotal: number;
  grandTotal: number;
  currencyCode: string;
  orderStatus: string;
  paymentStatus: string;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
  paymentDetails: OrderPaymentDetail[];
}

export interface OrderQueryParams {
  pageNumber?: number;
  pageSize?: number;
  status?: string;
}

export interface PagedOrdersResult {
  items: Order[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  hasExactTotal: boolean;
}

export const ORDER_STATUS_OPTIONS: readonly string[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
  'Refunded',
] as const;

export const ORDER_PAGE_SIZE_OPTIONS: readonly number[] = [10, 20, 50, 100] as const;

export type StatusTone = 'success' | 'info' | 'warning' | 'danger' | 'neutral';

export function getOrderStatusTone(status: string): StatusTone {
  switch (status.trim().toLowerCase()) {
    case 'delivered':
    case 'completed':
      return 'success';
    case 'confirmed':
    case 'processing':
    case 'packed':
    case 'shipped':
    case 'out for delivery':
      return 'info';
    case 'pending':
    case 'on hold':
      return 'warning';
    case 'cancelled':
    case 'canceled':
    case 'failed':
    case 'returned':
    case 'refunded':
      return 'danger';
    default:
      return 'neutral';
  }
}

export function getPaymentStatusTone(status: string): StatusTone {
  switch (status.trim().toLowerCase()) {
    case 'paid':
    case 'captured':
    case 'succeeded':
    case 'success':
    case 'completed':
      return 'success';
    case 'partially paid':
    case 'authorized':
    case 'processing':
      return 'info';
    case 'unpaid':
    case 'pending':
    case 'created':
      return 'warning';
    case 'failed':
    case 'refunded':
    case 'partially refunded':
    case 'cancelled':
    case 'canceled':
      return 'danger';
    default:
      return 'neutral';
  }
}
