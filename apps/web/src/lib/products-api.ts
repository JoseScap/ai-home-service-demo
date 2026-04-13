import { apiRequest } from "@/lib/api-client";

export type ProductRecord = {
  _id: string;
  sku: string;
  name: string;
  category: string;
  description?: string;
  price: number;
  currency: string;
  stock?: number;
  tags?: string[];
  createdAt?: string;
  updatedAt?: string;
};

export function listProducts() {
  return apiRequest<ProductRecord[]>("/products");
}
