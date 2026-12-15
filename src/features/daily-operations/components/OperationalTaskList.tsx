import * as React from "react";
import { OperationalTask } from "@/types/daily-operations";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertCircle, ArrowRight, CheckCircle2, AlertTriangle, Info } from "lucide-react";
import Link from "next/link";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

interface OperationalTaskListProps {
  tasks: OperationalTask[];
}

export function OperationalTaskList({ tasks }: OperationalTaskListProps) {
  if (tasks.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Requires Attention</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center py-8 text-center">
          <CheckCircle2 className="h-10 w-10 text-emerald-500 mb-3" />
          <p className="text-foreground font-medium">All caught up!</p>
          <p className="text-sm text-muted-foreground mt-1">No operational items require your attention right now.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-full flex flex-col">
      <CardHeader>
        <CardTitle className="text-lg flex items-center justify-between">
          <span>Requires Attention</span>
          <span className="bg-primary text-primary-foreground text-xs px-2 py-0.5 rounded-full font-semibold">
            {tasks.length}
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1 overflow-auto">
        <div className="space-y-4">
          {tasks.map(task => (
            <div key={task.id} className="flex gap-4 p-4 rounded-lg border border-border bg-card hover:bg-muted/50 transition-colors group relative">
              <div className="mt-0.5 shrink-0">
                {task.severity === "CRITICAL" && <AlertCircle className="h-5 w-5 text-rose-500" />}
                {task.severity === "WARNING" && <AlertTriangle className="h-5 w-5 text-amber-500" />}
                {task.severity === "INFO" && <Info className="h-5 w-5 text-sky-500" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-start mb-1">
                  <h4 className="text-sm font-semibold text-foreground truncate pr-2">{task.title}</h4>
                  <span className="text-xs text-muted-foreground whitespace-nowrap">
                    {format(new Date(task.createdAt), "HH:mm")}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground line-clamp-2 mb-3">
                  {task.description}
                </p>
                <div className="flex items-center justify-between mt-auto">
                  <span className="text-xs font-mono bg-muted px-1.5 py-0.5 rounded text-muted-foreground">
                    {task.category}
                  </span>
                  <Button asChild variant="ghost" size="sm" className="h-7 text-xs -mr-2">
                    <Link href={task.relatedRoute}>
                      Review <ArrowRight className="ml-1 h-3 w-3" />
                    </Link>
                  </Button>
                </div>
              </div>
              {/* Optional unread/new dot */}
              <div className={cn(
                "absolute left-0 top-0 bottom-0 w-0.5 rounded-l-lg",
                task.severity === "CRITICAL" ? "bg-rose-500" : 
                task.severity === "WARNING" ? "bg-amber-500" : "bg-sky-500"
              )} />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
