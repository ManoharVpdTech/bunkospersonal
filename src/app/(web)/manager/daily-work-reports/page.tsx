import { redirect } from "next/navigation";

export default function ManagerDailyWorkReportsRedirectPage() {
  redirect("/manager/reports?tab=daily-work");
}
  