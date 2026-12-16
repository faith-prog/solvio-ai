import type { components } from './generated/solvio-v1';
import type { BomComponent, CaseListItem, OrderDetail, OrderItem, OrderSummary, PaginatedResponse } from '../types/domain';

type Schemas = components['schemas'];
type OptionalFields<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;

export type QueueCase = Pick<CaseListItem, 'id' | 'caseNumber' | 'caseType' | 'status' | 'createdAt'> &
  Partial<Pick<CaseListItem, 'orderNumber' | 'customerCompany' | 'productName' | 'productSku' | 'componentCode' | 'componentName' | 'affectedQuantity'>>;
export type QueuePage = PaginatedResponse<QueueCase> & { hasNext?: boolean };
export type OrderSearchRow = OptionalFields<OrderSummary, 'contactName' | 'city' | 'primaryProductName'>;
type OrderComponentView = OptionalFields<BomComponent, 'category' | 'warehouseStockTotal' | 'unitWeightKg'>;
type OrderItemView = Omit<OptionalFields<OrderItem, 'sku' | 'productName' | 'variant'>, 'bomComponents'> &
  { bomComponents: OrderComponentView[] };
export type OrderDetailsView = Omit<OptionalFields<OrderDetail, 'contactName' | 'contactEmail' | 'shippingAddress' | 'city'>, 'items'> &
  { items: OrderItemView[] };

export function toCasePage(page: Schemas['PaginatedCases']): QueuePage {
  return {
    items: page.items,
    page: page.page,
    limit: page.limit,
    totalItems: page.total,
    totalPages: Math.max(1, Math.ceil(page.total / page.limit)),
    hasNext: page.hasNext,
  };
}

export function toOrderSummary(order: Schemas['OrderSummary']): OrderSearchRow {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    customerCompany: order.customerName,
    orderDate: order.purchasedAt,
    itemCount: order.itemCount,
  };
}

export function toOrderDetail(order: Schemas['OrderDetail']): OrderDetailsView {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    customerCompany: order.customerName,
    serviceArea: order.serviceAreaCode,
    orderDate: order.purchasedAt,
    items: order.items.map((item) => ({
      id: item.id,
      sku: item.product.sku,
      productName: item.product.name,
      quantityOrdered: item.quantity,
      bomComponents: item.components.map((component) => ({
        id: component.id,
        code: component.sku,
        name: component.name,
        quantityPerUnit: component.quantityPerProduct,
        replaceability: component.requiresTechnician ? 'TECHNICIAN_REQUIRED' : 'SHIPPABLE_PART',
      })),
    })),
  };
}
