import { apiRequest } from "@/lib/api-client";

export type SaleItem = {
  productSku: string;
  quantity: number;
  unitPrice: number;
};

export type SaleRecord = {
  _id: string;
  orderNumber: string;
  chatId: string;
  customerName?: string;
  address?: string;
  items: SaleItem[];
  total: number;
  currency: string;
  status: "created" | "confirmed" | "packed" | "shipped" | "delivered" | "cancelled";
  createdAt?: string;
  updatedAt?: string;
};

export function listSales(status?: SaleRecord["status"]) {
  const params = new URLSearchParams();
  if (status) {
    params.set("status", status);
  }

  const query = params.toString();
  return apiRequest<SaleRecord[]>(`/sales${query ? `?${query}` : ""}`);
}
