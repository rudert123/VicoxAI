import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { ScrapingJob } from "@shared/schema";
import { Clock } from "lucide-react";

const INTERVALS = [
  { label: "5 seconds", value: "5sec" },
  { label: "1 minute", value: "1min" },
  { label: "5 minutes", value: "5min" },
  { label: "30 minutes", value: "30min" },
  { label: "1 hour", value: "1hour" },
  { label: "Daily", value: "daily" },
];

export default function Scheduler() {
  const { toast } = useToast();
  const { data: jobs, isLoading } = useQuery<ScrapingJob[]>({
    queryKey: ["/api/schedule"],
  });

  const updateJobMutation = useMutation({
    mutationFn: async ({
      jobId,
      updates,
    }: {
      jobId: string;
      updates: Partial<ScrapingJob>;
    }) => {
      return await apiRequest("PATCH", `/api/schedule/${jobId}`, updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/schedule"] });
      toast({
        title: "Updated",
        description: "Scraping schedule updated successfully",
      });
    },
  });

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col gap-6 p-6">
      <div>
        <h1 className="text-3xl font-bold">Scheduler</h1>
        <p className="text-muted-foreground">Configure scraping intervals for each source</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {jobs?.map((job) => (
          <Card key={job.id} data-testid={`job-${job.source}`}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg capitalize">{job.source}</CardTitle>
                <Badge variant={job.enabled ? "default" : "secondary"}>
                  {job.enabled ? "Enabled" : "Disabled"}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <Label htmlFor={`enabled-${job.id}`}>Active</Label>
                <Switch
                  id={`enabled-${job.id}`}
                  checked={job.enabled}
                  onCheckedChange={(checked) =>
                    updateJobMutation.mutate({
                      jobId: job.id,
                      updates: { enabled: checked },
                    })
                  }
                  data-testid={`switch-${job.source}`}
                />
              </div>

              <div>
                <Label className="mb-2 block">Interval</Label>
                <div className="grid grid-cols-2 gap-2">
                  {INTERVALS.map((interval) => (
                    <Button
                      key={interval.value}
                      variant={job.interval === interval.value ? "default" : "outline"}
                      size="sm"
                      onClick={() =>
                        updateJobMutation.mutate({
                          jobId: job.id,
                          updates: { interval: interval.value },
                        })
                      }
                      className="text-xs"
                      data-testid={`interval-${job.source}-${interval.value}`}
                    >
                      {interval.label}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Articles</span>
                  <span className="font-medium">{job.articleCount}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Errors</span>
                  <span className="font-medium">{job.errorCount}</span>
                </div>
                {job.lastRun && (
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Last Run</span>
                    <span className="font-medium font-mono text-xs">
                      {new Date(job.lastRun).toLocaleString()}
                    </span>
                  </div>
                )}
                {job.nextRun && (
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Next Run</span>
                    <span className="font-medium font-mono text-xs flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {new Date(job.nextRun).toLocaleString()}
                    </span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
