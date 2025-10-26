import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Download } from "lucide-react";
import type { ActivityLog } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

export default function Logs() {
  const [level, setLevel] = useState<string>("all");
  const { toast } = useToast();

  const { data: logs, isLoading } = useQuery<ActivityLog[]>({
    queryKey: ["/api/logs", { level: level === "all" ? undefined : level }],
    refetchInterval: 3000,
  });

  const handleDownload = () => {
    if (!logs || logs.length === 0) return;
    
    const logText = logs
      .map((log) => `[${new Date(log.timestamp).toISOString()}] [${log.level}] ${log.message}`)
      .join("\n");
    
    const blob = new Blob([logText], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ai-bot-logs-${new Date().toISOString()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    
    toast({
      title: "Downloaded",
      description: "Logs downloaded successfully",
    });
  };

  const getLevelColor = (level: string) => {
    switch (level) {
      case "ERROR":
        return "destructive";
      case "WARNING":
        return "secondary";
      case "SUCCESS":
        return "default";
      default:
        return "outline";
    }
  };

  return (
    <div className="flex h-full flex-col gap-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Logs</h1>
          <p className="text-muted-foreground">Track all system activities</p>
        </div>
        <Button onClick={handleDownload} disabled={!logs?.length} data-testid="button-download">
          <Download className="h-4 w-4 mr-2" />
          Download
        </Button>
      </div>

      <Tabs value={level} onValueChange={setLevel} className="flex-1 flex flex-col min-h-0">
        <TabsList>
          <TabsTrigger value="all" data-testid="tab-all">All</TabsTrigger>
          <TabsTrigger value="INFO" data-testid="tab-info">Info</TabsTrigger>
          <TabsTrigger value="WARNING" data-testid="tab-warning">Warning</TabsTrigger>
          <TabsTrigger value="ERROR" data-testid="tab-error">Error</TabsTrigger>
          <TabsTrigger value="SUCCESS" data-testid="tab-success">Success</TabsTrigger>
        </TabsList>

        <TabsContent value={level} className="flex-1 min-h-0 mt-6">
          <Card className="h-full flex flex-col">
            <CardContent className="p-6 flex-1 overflow-y-auto font-mono text-sm">
              {isLoading ? (
                <div className="flex h-full items-center justify-center">
                  <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
                </div>
              ) : logs && logs.length > 0 ? (
                <div className="space-y-2">
                  {logs.map((log) => (
                    <div
                      key={log.id}
                      className="flex gap-3 py-2 border-b border-border/50 last:border-0"
                      data-testid={`log-${log.id}`}
                    >
                      <span className="text-muted-foreground text-xs whitespace-nowrap">
                        {new Date(log.timestamp).toLocaleTimeString()}
                      </span>
                      <Badge variant={getLevelColor(log.level)} className="text-xs shrink-0">
                        {log.level}
                      </Badge>
                      <span className="flex-1">{log.message}</span>
                      {log.source && (
                        <Badge variant="outline" className="text-xs shrink-0">
                          {log.source}
                        </Badge>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex h-full items-center justify-center">
                  <p className="text-muted-foreground">No logs available</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
