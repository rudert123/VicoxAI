import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Activity, Database, Globe, TrendingUp } from "lucide-react";
import type { Stats } from "@shared/schema";

export default function Dashboard() {
  const { data: stats, isLoading } = useQuery<Stats>({
    queryKey: ["/api/stats"],
    refetchInterval: 5000,
  });

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-sm text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  const statCards = [
    {
      title: "System Status",
      value: stats?.activeScraping ? "Active" : "Idle",
      icon: Activity,
      badge: stats?.activeScraping ? "Running" : "Idle",
      badgeVariant: stats?.activeScraping ? "default" : "secondary" as const,
    },
    {
      title: "Total Knowledge",
      value: stats?.totalKnowledge.toLocaleString() || "0",
      icon: Database,
      change: stats?.knowledgeGrowth ? `+${stats.knowledgeGrowth}%` : undefined,
    },
    {
      title: "API Requests Today",
      value: stats?.apiRequestsToday.toLocaleString() || "0",
      icon: Globe,
    },
  ];

  return (
    <div className="flex h-full flex-col gap-6 p-6">
      <div>
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">Monitor your AI learning bot in real-time</p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {statCards.map((stat) => (
          <Card key={stat.title} data-testid={`card-${stat.title.toLowerCase().replace(/\s/g, '-')}`}>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
              <stat.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="flex items-end justify-between">
                <div>
                  <div className="text-2xl font-bold">{stat.value}</div>
                  {stat.change && (
                    <p className="text-xs text-green-600 dark:text-green-400 flex items-center gap-1 mt-1">
                      <TrendingUp className="h-3 w-3" />
                      {stat.change}
                    </p>
                  )}
                </div>
                {stat.badge && (
                  <Badge variant={stat.badgeVariant} data-testid={`badge-${stat.badge.toLowerCase()}`}>
                    {stat.badge}
                  </Badge>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Live Scraping Monitor</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {stats?.scrapingStatus && Object.entries(stats.scrapingStatus).map(([source, data]) => (
                <div key={source} className="flex items-center justify-between" data-testid={`scraping-${source}`}>
                  <div className="flex items-center gap-3">
                    <div className={`h-2 w-2 rounded-full ${
                      data.status === 'active' ? 'bg-green-500 animate-pulse' :
                      data.status === 'error' ? 'bg-red-500' :
                      'bg-gray-400'
                    }`} />
                    <div>
                      <p className="font-medium capitalize">{source}</p>
                      <p className="text-xs text-muted-foreground">
                        Last update: {data.lastUpdate || 'Never'}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium">{data.count} articles</p>
                    <Badge variant="outline" className="text-xs">
                      {data.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 max-h-64 overflow-y-auto">
              {stats?.recentActivity?.length ? (
                stats.recentActivity.map((activity, idx) => (
                  <div key={idx} className="flex gap-3 text-sm" data-testid={`activity-${idx}`}>
                    <span className="font-mono text-xs text-muted-foreground whitespace-nowrap">
                      {activity.timestamp}
                    </span>
                    <span className="flex-1">{activity.event}</span>
                    {activity.source && (
                      <Badge variant="secondary" className="text-xs">{activity.source}</Badge>
                    )}
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground text-center py-8">No recent activity</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
