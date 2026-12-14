import { ReportCategory, ReportFilter, ReportDataset } from "@/types/reports";
import { apiFetch } from "@/lib/api/client";

export interface IReportService {
  getReport(category: ReportCategory, filter: ReportFilter): Promise<ReportDataset>;
}

class ApiReportService implements IReportService {
  async getReport(category: ReportCategory, filter: ReportFilter): Promise<ReportDataset> {
    const params = new URLSearchParams({ category });
    if (filter.stationId && filter.stationId !== "ALL") {
      params.set("stationId", filter.stationId);
    }
    if (filter.dateFrom) params.set("dateFrom", filter.dateFrom);
    if (filter.dateTo) params.set("dateTo", filter.dateTo);
    if (filter.fuelType && filter.fuelType !== "ALL") {
      params.set("fuelType", filter.fuelType);
    }
    return apiFetch<ReportDataset>(`/insights/reports?${params.toString()}`);
  }
}

export const MockReportService = new ApiReportService();
