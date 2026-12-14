import * as React from "react";
import { OperationalActivity } from "@/types/daily-operations";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { CheckCircle2, AlertTriangle, AlertCircle } from "lucide-react";
import { format } from "date-fns";

interface OperationalActivityListProps {
  activities: OperationalActivity[];
}

export function OperationalActivityList({ activities }: OperationalActivityListProps) {
  if (activities.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Recent Activity</CardTitle>
        </CardHeader>
        <CardContent className="py-8 text-center text-muted-foreground text-sm">
          No recent activity to display for this date.
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-full flex flex-col">
      <CardHeader>
        <CardTitle className="text-lg">Recent Activity</CardTitle>
      </CardHeader>
      <CardContent className="flex-1 overflow-auto">
        <div className="relative border-l border-border ml-3 space-y-6 pb-4">
          {activities.map((activity, idx) => (
            <div key={activity.id} className="relative pl-6">
              {/* Timeline marker */}
              <div className="absolute -left-2.5 top-1 h-5 w-5 rounded-full border-4 border-card bg-background flex items-center justify-center">
                {activity.status === "SUCCESS" && <CheckCircle2 className="h-3 w-3 text-emerald-500 bg-background rounded-full" />}
                {activity.status === "PENDING" && <AlertTriangle className="h-3 w-3 text-amber-500 bg-background rounded-full" />}
                {activity.status === "FAILED" && <AlertCircle className="h-3 w-3 text-rose-500 bg-background rounded-full" />}
              </div>
              
              <div className="flex flex-col">
                <span className="text-xs font-medium text-muted-foreground mb-1">
                  {format(new Date(activity.timestamp), "HH:mm")} • {activity.category}
                </span>
                <p className="text-sm text-foreground">
                  {activity.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
