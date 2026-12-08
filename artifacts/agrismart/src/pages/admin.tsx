import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  customFetch,
  getAdminListUsersQueryKey,
  useAdminListUsers,
  useAdminUpdateUserRole,
} from "@workspace/api-client-react";
import {
  Users,
  ShieldCheck,
  User,
  Search,
  ServerCrash,
  Activity,
  Megaphone,
  Trash2,
  Plus,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useIsAdmin } from "@/hooks/use-is-admin";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface AdminStatusResponse {
  checkedAt: string;
  database: string;
  stats: { users: number; farms: number; crops: number };
  integrations: {
    clerkAuthConfigured: boolean;
    dataGovInConfigured: boolean;
    diseaseInferenceConfigured: boolean;
    aiChatConfigured: boolean;
    openMeteoWeather: string;
  };
  recentErrorCount: number;
}

interface ServiceErrorRecord {
  id: number;
  timestamp: string;
  service: string;
  method: string;
  path: string;
  statusCode: number;
  message: string;
}

interface AdvisoryRecord {
  id: number;
  title: string;
  message: string;
  region: string;
  severity: "info" | "warning" | "urgent";
  createdAt: string;
  createdBy: string;
}

export default function Admin() {
  const { isAdmin, me, isLoading: meLoading } = useIsAdmin();
  const [search, setSearch] = useState("");
  const [advisoryForm, setAdvisoryForm] = useState({
    title: "",
    message: "",
    region: "Gujarat",
    severity: "info" as "info" | "warning" | "urgent",
  });
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: users, isLoading } = useAdminListUsers({
    query: { enabled: isAdmin, queryKey: getAdminListUsersQueryKey() },
  });
  const updateRole = useAdminUpdateUserRole();

  const { data: sysStatus } = useQuery({
    queryKey: ["admin-status"],
    queryFn: () => customFetch<AdminStatusResponse>("/api/admin/status"),
    enabled: isAdmin,
  });

  const { data: errorLogs } = useQuery({
    queryKey: ["admin-errors"],
    queryFn: () => customFetch<ServiceErrorRecord[]>("/api/admin/errors"),
    enabled: isAdmin,
  });

  const { data: advisories } = useQuery({
    queryKey: ["admin-advisories"],
    queryFn: () => customFetch<AdvisoryRecord[]>("/api/admin/advisories"),
    enabled: isAdmin,
  });

  const createAdvisoryMutation = useMutation({
    mutationFn: () =>
      customFetch<AdvisoryRecord>("/api/admin/advisories", {
        method: "POST",
        body: JSON.stringify(advisoryForm),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-advisories"] });
      queryClient.invalidateQueries({ queryKey: ["platform-advisories"] });
      setAdvisoryForm({ title: "", message: "", region: "Gujarat", severity: "info" });
      toast({ title: "Advisory published" });
    },
    onError: () => toast({ title: "Failed to publish advisory", variant: "destructive" }),
  });

  const deleteAdvisoryMutation = useMutation({
    mutationFn: (id: number) =>
      customFetch<void>(`/api/admin/advisories/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-advisories"] });
      queryClient.invalidateQueries({ queryKey: ["platform-advisories"] });
      toast({ title: "Advisory removed" });
    },
    onError: () => toast({ title: "Failed to remove advisory", variant: "destructive" }),
  });

  const handleRoleChange = (userId: string, newRole: string) => {
    updateRole.mutate(
      { id: userId, data: { role: newRole as "farmer" | "admin" } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getAdminListUsersQueryKey() });
          toast({ title: "Role updated successfully" });
        },
        onError: () => {
          toast({ title: "Failed to update role", variant: "destructive" });
        },
      },
    );
  };

  if (meLoading) {
    return <Skeleton className="h-40 w-full" />;
  }

  if (!isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-center gap-4">
        <ShieldCheck className="h-16 w-16 text-muted-foreground/30" />
        <h2 className="text-2xl font-bold text-foreground">Access Restricted</h2>
        <p className="text-muted-foreground max-w-sm">
          You need administrator privileges to view or modify platform administration data.
        </p>
      </div>
    );
  }

  const filtered = search.trim()
    ? (users ?? []).filter(
        (u) =>
          u.name?.toLowerCase().includes(search.toLowerCase()) ||
          u.email.toLowerCase().includes(search.toLowerCase()),
      )
    : (users ?? []);

  const adminCount = (users ?? []).filter((u) => u.role === "admin").length;
  const userCount = (users ?? []).filter((u) => u.role !== "admin").length;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <ShieldCheck className="h-7 w-7 text-primary" />
          Admin Control Center
        </h1>
        <p className="text-muted-foreground mt-1">
          Manage farmer accounts, regional advisories, integration health, and API error telemetry.
        </p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Users</CardTitle>
            <Users className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{users?.length ?? "—"}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Admins / Farmers</CardTitle>
            <User className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {isLoading ? "—" : `${adminCount} / ${userCount}`}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Database Status</CardTitle>
            <Activity className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold capitalize">{sysStatus?.database ?? "…"}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Captured Errors</CardTitle>
            <ServerCrash className="h-4 w-4 text-amber-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{sysStatus?.recentErrorCount ?? errorLogs?.length ?? 0}</div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="users" className="space-y-4">
        <TabsList className="flex flex-wrap h-auto">
          <TabsTrigger value="users">Farmer & Admin Accounts</TabsTrigger>
          <TabsTrigger value="advisories">Platform Advisories</TabsTrigger>
          <TabsTrigger value="status">System & API Status</TabsTrigger>
          <TabsTrigger value="errors">Service Error Monitor</TabsTrigger>
        </TabsList>

        {/* Users Tab */}
        <TabsContent value="users">
          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
                <CardTitle>All Registered Accounts</CardTitle>
                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by name or email…"
                    className="pl-9"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => <Skeleton key={i} className="h-14 w-full" />)}
                </div>
              ) : filtered.length === 0 ? (
                <div className="py-12 text-center text-muted-foreground">
                  <Users className="h-10 w-10 mx-auto mb-2 opacity-30" />
                  <p>{search ? "No users match your search." : "No users found."}</p>
                </div>
              ) : (
                <div className="divide-y">
                  {filtered.map((u) => {
                    const initials = (u.name || u.email || "?")
                      .split(" ")
                      .map((w: string) => w[0])
                      .slice(0, 2)
                      .join("")
                      .toUpperCase();
                    const isSelf = u.id === me?.id;

                    return (
                      <div
                        key={u.id}
                        className="flex items-center gap-4 py-3 hover:bg-muted/30 rounded-lg px-2 -mx-2 transition-colors"
                      >
                        <Avatar className="h-10 w-10 shrink-0">
                          <AvatarImage src={undefined} />
                          <AvatarFallback className="bg-primary/10 text-primary text-sm font-semibold">
                            {initials}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-medium text-sm truncate">{u.name ?? "(no name)"}</p>
                            {isSelf && <Badge variant="outline" className="text-xs py-0">You</Badge>}
                          </div>
                          <p className="text-xs text-muted-foreground truncate">
                            {u.email} · {u.farmsCount ?? 0} farms {u.state ? `· ${u.state}` : ""}
                          </p>
                        </div>
                        <div className="shrink-0">
                          {isSelf ? (
                            <Badge className="bg-primary/10 text-primary border-primary/20">
                              <ShieldCheck className="h-3 w-3 mr-1" />
                              {u.role}
                            </Badge>
                          ) : (
                            <Select
                              value={u.role ?? "farmer"}
                              onValueChange={(v) => handleRoleChange(String(u.id), v)}
                              disabled={updateRole.isPending}
                            >
                              <SelectTrigger className="w-28 h-8 text-xs">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="farmer">Farmer</SelectItem>
                                <SelectItem value="admin">Admin</SelectItem>
                              </SelectContent>
                            </Select>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Advisories Tab */}
        <TabsContent value="advisories" className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5 h-fit">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Megaphone className="h-4 w-4 text-primary" /> Publish Platform Advisory
              </CardTitle>
              <CardDescription>Displayed on the Farmer Dashboard.</CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  createAdvisoryMutation.mutate();
                }}
                className="space-y-3"
              >
                <div className="space-y-1">
                  <Label>Title *</Label>
                  <Input
                    required
                    value={advisoryForm.title}
                    onChange={(e) => setAdvisoryForm({ ...advisoryForm, title: e.target.value })}
                    placeholder="e.g. Saurashtra Cotton Pink Bollworm Alert"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label>Region</Label>
                    <Input
                      value={advisoryForm.region}
                      onChange={(e) => setAdvisoryForm({ ...advisoryForm, region: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Severity</Label>
                    <Select
                      value={advisoryForm.severity}
                      onValueChange={(v) =>
                        setAdvisoryForm({ ...advisoryForm, severity: v as "info" | "warning" | "urgent" })
                      }
                    >
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="info">Info</SelectItem>
                        <SelectItem value="warning">Warning</SelectItem>
                        <SelectItem value="urgent">Urgent</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-1">
                  <Label>Message *</Label>
                  <Textarea
                    required
                    rows={3}
                    value={advisoryForm.message}
                    onChange={(e) => setAdvisoryForm({ ...advisoryForm, message: e.target.value })}
                    placeholder="Clear, verified farmer guidance..."
                  />
                </div>
                <Button type="submit" className="w-full" disabled={createAdvisoryMutation.isPending}>
                  <Plus className="mr-2 h-4 w-4" /> Publish Advisory
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle className="text-base">Active Platform Advisories</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {advisories?.length ? (
                advisories.map((adv) => (
                  <div key={adv.id} className="flex items-start justify-between gap-3 rounded-lg border p-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm">{adv.title}</span>
                        <Badge variant="outline" className="text-[10px]">{adv.region}</Badge>
                        <Badge variant="secondary" className="text-[10px]">{adv.severity}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">{adv.message}</p>
                    </div>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="text-muted-foreground hover:text-destructive shrink-0"
                      onClick={() => deleteAdvisoryMutation.mutate(adv.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">No advisories published.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* System Health Tab */}
        <TabsContent value="status">
          <Card>
            <CardHeader>
              <CardTitle>External Integrations & System Health</CardTitle>
              <CardDescription>
                Shows configuration presence only (secrets are never exposed).
              </CardDescription>
            </CardHeader>
            <CardContent className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
              <div className="rounded-lg border p-4">
                <p className="text-xs text-muted-foreground">Database</p>
                <p className="font-semibold mt-1">{sysStatus?.database ?? "checking..."}</p>
              </div>
              <div className="rounded-lg border p-4">
                <p className="text-xs text-muted-foreground">Clerk Authentication</p>
                <p className="font-semibold mt-1">
                  {sysStatus?.integrations.clerkAuthConfigured ? "Configured (Production)" : "Not configured / Demo"}
                </p>
              </div>
              <div className="rounded-lg border p-4">
                <p className="text-xs text-muted-foreground">data.gov.in AGMARKNET Key</p>
                <p className="font-semibold mt-1">
                  {sysStatus?.integrations.dataGovInConfigured ? "Configured on backend" : "Not configured (CSV/Demo active)"}
                </p>
              </div>
              <div className="rounded-lg border p-4">
                <p className="text-xs text-muted-foreground">Leaf Disease Vision Endpoint</p>
                <p className="font-semibold mt-1">
                  {sysStatus?.integrations.diseaseInferenceConfigured ? "External model configured" : "Local colour heuristic fallback"}
                </p>
              </div>
              <div className="rounded-lg border p-4">
                <p className="text-xs text-muted-foreground">AgriBot AI Chat Endpoint</p>
                <p className="font-semibold mt-1">
                  {sysStatus?.integrations.aiChatConfigured ? "External AI configured" : "Offline trilingual guide"}
                </p>
              </div>
              <div className="rounded-lg border p-4">
                <p className="text-xs text-muted-foreground">Open-Meteo Weather</p>
                <p className="font-semibold mt-1">Keyless Live API + Fallback</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Errors Tab */}
        <TabsContent value="errors">
          <Card>
            <CardHeader>
              <CardTitle>Recent API & Service Errors</CardTitle>
              <CardDescription>Captures upstream API timeouts, 5xx errors, and fallback triggers.</CardDescription>
            </CardHeader>
            <CardContent>
              {errorLogs && errorLogs.length > 0 ? (
                <div className="divide-y text-sm">
                  {errorLogs.map((err) => (
                    <div key={err.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <p className="font-medium">
                          <Badge variant="outline" className="mr-2">{err.service}</Badge>
                          {err.method} {err.path} ({err.statusCode})
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">{err.message}</p>
                      </div>
                      <span className="text-xs text-muted-foreground shrink-0">
                        {new Date(err.timestamp).toLocaleString("en-IN")}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground py-8 text-center">
                  No backend API errors recorded in this session.
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
