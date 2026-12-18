import { DashboardLoadingState } from "@/components/dashboard/DashboardLoadingState";

export default function Loading() {
  return (
    <div className="min-h-screen bg-background p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <DashboardLoadingState />
    </div>
  );
}
