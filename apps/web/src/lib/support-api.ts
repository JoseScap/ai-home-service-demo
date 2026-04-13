import { apiRequest } from "@/lib/api-client";

export type SupportCaseRecord = {
  _id: string;
  caseNumber: string;
  chatId: string;
  orderNumber: string;
  saleId: string;
  status: "open" | "in_review" | "resolved";
  requiresHuman: boolean;
  summary: string;
  customerName?: string;
  createdAt?: string;
  updatedAt?: string;
};

export function listSupportCases(status?: SupportCaseRecord["status"]) {
  const params = new URLSearchParams();
  if (status) {
    params.set("status", status);
  }

  const query = params.toString();
  return apiRequest<SupportCaseRecord[]>(`/support/cases${query ? `?${query}` : ""}`);
}
