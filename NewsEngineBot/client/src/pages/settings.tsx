import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Eye, EyeOff, Save, Key, Database, Github } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Setting } from "@shared/schema";

export default function Settings() {
  const { toast } = useToast();
  const [showApiKey, setShowApiKey] = useState(false);
  const [showGithubToken, setShowGithubToken] = useState(false);
  
  const [openaiKey, setOpenaiKey] = useState("");
  const [githubOwner, setGithubOwner] = useState("");
  const [githubRepo, setGithubRepo] = useState("");
  const [githubToken, setGithubToken] = useState("");
  const [autoBackup, setAutoBackup] = useState(true);

  const { data: settings } = useQuery<Setting[]>({
    queryKey: ["/api/settings"],
  });

  useEffect(() => {
    if (settings) {
      settings.forEach((setting) => {
        switch (setting.key) {
          case "openai_api_key":
            setOpenaiKey(setting.value);
            break;
          case "github_owner":
            setGithubOwner(setting.value);
            break;
          case "github_repo":
            setGithubRepo(setting.value);
            break;
          case "github_token":
            setGithubToken(setting.value);
            break;
          case "auto_backup":
            setAutoBackup(setting.value === "true");
            break;
        }
      });
    }
  }, [settings]);

  const saveMutation = useMutation({
    mutationFn: async (settings: Array<{ key: string; value: string }>) => {
      return await apiRequest("POST", "/api/settings", { settings });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/settings"] });
      toast({
        title: "Saved",
        description: "Settings saved successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to save settings",
        variant: "destructive",
      });
    },
  });

  const handleSave = () => {
    saveMutation.mutate([
      { key: "openai_api_key", value: openaiKey },
      { key: "github_owner", value: githubOwner },
      { key: "github_repo", value: githubRepo },
      { key: "github_token", value: githubToken },
      { key: "auto_backup", value: autoBackup.toString() },
    ]);
  };

  const handleBackupNow = async () => {
    try {
      await apiRequest("POST", "/api/backup", {});
      toast({
        title: "Backup Started",
        description: "Knowledge base backup to GitHub initiated",
      });
    } catch (error) {
      toast({
        title: "Backup Failed",
        description: "Failed to backup to GitHub",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="flex h-full flex-col gap-6 p-6 overflow-y-auto">
      <div>
        <h1 className="text-3xl font-bold">Settings</h1>
        <p className="text-muted-foreground">Configure your AI learning bot</p>
      </div>

      <div className="space-y-6 max-w-3xl">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Key className="h-5 w-5" />
              <CardTitle>OpenAI Configuration</CardTitle>
            </div>
            <CardDescription>
              Enter your OpenAI API key to enable AI learning and chat features
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="openai-key">API Key</Label>
              <div className="relative mt-2">
                <Input
                  id="openai-key"
                  type={showApiKey ? "text" : "password"}
                  value={openaiKey}
                  onChange={(e) => setOpenaiKey(e.target.value)}
                  placeholder="sk-..."
                  className="pr-10"
                  data-testid="input-openai-key"
                />
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute right-0 top-0"
                  onClick={() => setShowApiKey(!showApiKey)}
                  data-testid="button-toggle-openai-key"
                >
                  {showApiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Get your API key from{" "}
                <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                  platform.openai.com
                </a>
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Github className="h-5 w-5" />
              <CardTitle>GitHub Backup</CardTitle>
            </div>
            <CardDescription>
              Configure automatic backup of knowledge base to GitHub repository
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <Label htmlFor="github-owner">Repository Owner</Label>
                <Input
                  id="github-owner"
                  value={githubOwner}
                  onChange={(e) => setGithubOwner(e.target.value)}
                  placeholder="username"
                  className="mt-2"
                  data-testid="input-github-owner"
                />
              </div>
              <div>
                <Label htmlFor="github-repo">Repository Name</Label>
                <Input
                  id="github-repo"
                  value={githubRepo}
                  onChange={(e) => setGithubRepo(e.target.value)}
                  placeholder="ai-learning"
                  className="mt-2"
                  data-testid="input-github-repo"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="github-token">Personal Access Token</Label>
              <div className="relative mt-2">
                <Input
                  id="github-token"
                  type={showGithubToken ? "text" : "password"}
                  value={githubToken}
                  onChange={(e) => setGithubToken(e.target.value)}
                  placeholder="ghp_..."
                  className="pr-10"
                  data-testid="input-github-token"
                />
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute right-0 top-0"
                  onClick={() => setShowGithubToken(!showGithubToken)}
                  data-testid="button-toggle-github-token"
                >
                  {showGithubToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Create a token at{" "}
                <a href="https://github.com/settings/tokens" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                  github.com/settings/tokens
                </a>
              </p>
            </div>
            <div className="flex items-center justify-between pt-4 border-t">
              <div>
                <Label htmlFor="auto-backup" className="text-base">Auto Backup</Label>
                <p className="text-sm text-muted-foreground">Backup after each learning session</p>
              </div>
              <Switch
                id="auto-backup"
                checked={autoBackup}
                onCheckedChange={setAutoBackup}
                data-testid="switch-auto-backup"
              />
            </div>
            <Button
              variant="outline"
              onClick={handleBackupNow}
              className="w-full"
              data-testid="button-backup-now"
            >
              Backup Now
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Database className="h-5 w-5" />
              <CardTitle>Database</CardTitle>
            </div>
            <CardDescription>
              Storage configuration for knowledge base
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Using in-memory SQLite storage. All knowledge is stored locally and can be backed up to GitHub.
            </p>
          </CardContent>
        </Card>

        <div className="flex justify-end pt-4">
          <Button
            onClick={handleSave}
            disabled={saveMutation.isPending}
            size="lg"
            data-testid="button-save"
          >
            {saveMutation.isPending ? (
              <>
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent mr-2" />
                Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                Save Settings
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
