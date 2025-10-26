import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Search, ExternalLink, ChevronDown, ChevronUp } from "lucide-react";
import type { Knowledge } from "@shared/schema";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function KnowledgePage() {
  const [search, setSearch] = useState("");
  const [source, setSource] = useState("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const { data: knowledge, isLoading } = useQuery<Knowledge[]>({
    queryKey: ["/api/knowledge", { search, source }],
  });

  const filteredKnowledge = knowledge?.filter((item) => {
    const matchesSearch = !search || 
      item.title.toLowerCase().includes(search.toLowerCase()) ||
      item.content.toLowerCase().includes(search.toLowerCase());
    const matchesSource = source === "all" || item.source.toLowerCase() === source.toLowerCase();
    return matchesSearch && matchesSource;
  });

  return (
    <div className="flex h-full flex-col gap-6 p-6">
      <div>
        <h1 className="text-3xl font-bold">Knowledge Base</h1>
        <p className="text-muted-foreground">Browse learned information from web scraping</p>
      </div>

      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search knowledge..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
                data-testid="input-search"
              />
            </div>
            <Select value={source} onValueChange={setSource}>
              <SelectTrigger className="w-full md:w-48" data-testid="select-source">
                <SelectValue placeholder="Filter by source" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Sources</SelectItem>
                <SelectItem value="bbc">BBC News</SelectItem>
                <SelectItem value="reuters">Reuters</SelectItem>
                <SelectItem value="techcrunch">TechCrunch</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="mt-4 text-sm text-muted-foreground">
            {filteredKnowledge?.length || 0} items found
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4 flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          </div>
        ) : filteredKnowledge && filteredKnowledge.length > 0 ? (
          filteredKnowledge.map((item) => (
            <Card key={item.id} data-testid={`knowledge-${item.id}`}>
              <CardHeader>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <CardTitle className="text-lg">{item.title}</CardTitle>
                    <div className="flex items-center gap-2 mt-2">
                      <Badge variant="secondary" className="text-xs capitalize">
                        {item.source}
                      </Badge>
                      {item.topic && (
                        <Badge variant="outline" className="text-xs">
                          {item.topic}
                        </Badge>
                      )}
                      <span className="text-xs text-muted-foreground">
                        {new Date(item.scrapedAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setExpandedId(expandedId === item.id ? null : item.id)}
                    data-testid={`button-expand-${item.id}`}
                  >
                    {expandedId === item.id ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {item.summary && (
                  <p className="text-sm text-muted-foreground mb-4">{item.summary}</p>
                )}
                {expandedId === item.id && (
                  <div className="space-y-4">
                    <div className="rounded-lg bg-muted p-4">
                      <p className="text-sm whitespace-pre-wrap">{item.content}</p>
                    </div>
                    {item.sourceUrl && (
                      <a
                        href={item.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 text-sm text-primary hover:underline"
                      >
                        <ExternalLink className="h-3 w-3" />
                        View original source
                      </a>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        ) : (
          <Card>
            <CardContent className="p-12 text-center">
              <p className="text-muted-foreground">No knowledge found. Start scraping to build your knowledge base!</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
