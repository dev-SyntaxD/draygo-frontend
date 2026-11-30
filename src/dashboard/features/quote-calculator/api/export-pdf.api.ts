import { apiClient } from '@/dashboard/lib/api/client';
import type { ExportPdfPayload } from '../types/quote-calculator.types';

export async function exportQuotePdf(payload: ExportPdfPayload): Promise<Blob> {
  return apiClient.postBlob('/api/v1/quote-calculator/export-pdf', payload);
}
