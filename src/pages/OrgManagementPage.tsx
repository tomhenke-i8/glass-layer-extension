import { useState, useEffect, useCallback } from "react";
import { usePageTitle } from "@/hooks/usePageTitle";
import { Building2, Users, UserPlus, Shield, Crown, Eye, Loader2, Trash2, Copy } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import type { Database } from "@/integrations/supabase/types";

type OrgRole = Database["public"]["Enums"]["org_role"];

interface OrgMember {
  id: string;
  user_id: string;
  role: OrgRole;
  joined_at: string;
  email?: string;
  display_name?: string;
}

interface Org {
  id: string;
  name: string;
  slug: string;
  created_at: string;
  member_count?: number;
}

const roleIcons: Record<OrgRole, typeof Crown> = {
  owner: Crown,
  admin: Shield,
  member: Users,
  viewer: Eye,
};

const roleColors: Record<OrgRole, string> = {
  owner: "bg-accent/20 text-accent border-accent/30",
  admin: "bg-primary/20 text-primary border-primary/30",
  member: "bg-secondary text-secondary-foreground border-border",
  viewer: "bg-muted text-muted-foreground border-border",
};

export default function OrgManagementPage() {
  const { user } = useAuth();
  usePageTitle("Organization");
  const [orgs, setOrgs] = useState<Org[]>([]);
  const [selectedOrg, setSelectedOrg] = useState<Org | null>(null);
  const [members, setMembers] = useState<OrgMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [membersLoading, setMembersLoading] = useState(false);
  const [showCreateOrg, setShowCreateOrg] = useState(false);
  const [showInvite, setShowInvite] = useState(false);
  const [newOrgName, setNewOrgName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<OrgRole>("member");
  const [creating, setCreating] = useState(false);
  const [inviting, setInviting] = useState(false);
  const [userRole, setUserRole] = useState<OrgRole | null>(null);

  useEffect(() => {
    if (user) loadOrgs();
  }, [user]);

  const loadOrgs = async () => {
    setLoading(true);
    const { data: memberEntries } = await supabase
      .from("org_members")
      .select("org_id, role")
      .eq("user_id", user!.id);

    if (!memberEntries?.length) {
      setOrgs([]);
      setLoading(false);
      return;
    }

    const orgIds = memberEntries.map((m) => m.org_id);
    const { data: orgData } = await supabase
      .from("organizations")
      .select("*")
      .in("id", orgIds);

    setOrgs(orgData || []);
    if (orgData?.length && !selectedOrg) {
      const first = orgData[0];
      setSelectedOrg(first);
      const entry = memberEntries.find((m) => m.org_id === first.id);
      setUserRole(entry?.role || null);
      loadMembers(first.id);
    }
    setLoading(false);
  };

  const loadMembers = async (orgId: string) => {
    setMembersLoading(true);
    const { data } = await supabase
      .from("org_members")
      .select("id, user_id, role, joined_at")
      .eq("org_id", orgId);

    if (data) {
      // Enrich with profile data
      const userIds = data.map((m) => m.user_id);
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, display_name")
        .in("user_id", userIds);

      const profileMap = new Map(profiles?.map((p) => [p.user_id, p]) || []);
      const enriched: OrgMember[] = data.map((m) => ({
        ...m,
        display_name: profileMap.get(m.user_id)?.display_name || "Unknown",
      }));
      setMembers(enriched);
    }
    setMembersLoading(false);
  };

  const handleCreateOrg = async () => {
    if (!newOrgName.trim()) return;
    setCreating(true);
    try {
      const slug = newOrgName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
      const { data: org, error } = await supabase
        .from("organizations")
        .insert({ name: newOrgName, slug, created_by: user!.id })
        .select()
        .single();

      if (error) throw error;

      // Add creator as owner
      await supabase.from("org_members").insert({
        org_id: org.id,
        user_id: user!.id,
        role: "owner" as OrgRole,
      });

      toast.success(`Organization "${newOrgName}" created!`);
      setNewOrgName("");
      setShowCreateOrg(false);
      loadOrgs();
    } catch (e: any) {
      toast.error(e.message || "Failed to create org");
    } finally {
      setCreating(false);
    }
  };

  const handleInvite = async () => {
    if (!inviteEmail.trim() || !selectedOrg) return;
    setInviting(true);
    toast.info(`Invitation sent to ${inviteEmail} (mock — email delivery coming soon)`);
    setInviteEmail("");
    setShowInvite(false);
    setInviting(false);
  };

  const handleRemoveMember = async (memberId: string) => {
    const { error } = await supabase.from("org_members").delete().eq("id", memberId);
    if (error) {
      toast.error("Failed to remove member");
    } else {
      toast.success("Member removed");
      if (selectedOrg) loadMembers(selectedOrg.id);
    }
  };

  const handleRoleChange = async (memberId: string, newRole: OrgRole) => {
    const { error } = await supabase
      .from("org_members")
      .update({ role: newRole })
      .eq("id", memberId);

    if (error) {
      toast.error("Failed to update role");
    } else {
      toast.success("Role updated");
      if (selectedOrg) loadMembers(selectedOrg.id);
    }
  };

  const selectOrg = (org: Org) => {
    setSelectedOrg(org);
    loadMembers(org.id);
    // Find user's role in this org
    supabase
      .from("org_members")
      .select("role")
      .eq("org_id", org.id)
      .eq("user_id", user!.id)
      .single()
      .then(({ data }) => setUserRole(data?.role || null));
  };

  const isAdmin = userRole === "owner" || userRole === "admin";

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Organizations</h2>
          <p className="text-muted-foreground mt-1">Manage your team and access controls</p>
        </div>

        <Dialog open={showCreateOrg} onOpenChange={setShowCreateOrg}>
          <DialogTrigger asChild>
            <Button>
              <Building2 className="h-4 w-4 mr-2" />
              New Organization
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Organization</DialogTitle>
              <DialogDescription>Set up a new team workspace for Glass AI.</DialogDescription>
            </DialogHeader>
            <Input
              placeholder="Organization name"
              value={newOrgName}
              onChange={(e) => setNewOrgName(e.target.value)}
            />
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowCreateOrg(false)}>Cancel</Button>
              <Button onClick={handleCreateOrg} disabled={creating || !newOrgName.trim()}>
                {creating && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                Create
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {orgs.length === 0 ? (
        <Card className="border-dashed border-2 border-border">
          <CardContent className="p-12 text-center">
            <Building2 className="h-10 w-10 mx-auto text-muted-foreground/50 mb-4" />
            <h3 className="font-semibold text-lg">No organizations yet</h3>
            <p className="text-muted-foreground text-sm mt-1 mb-4">
              Create an organization to collaborate with your team.
            </p>
            <Button onClick={() => setShowCreateOrg(true)}>
              <Building2 className="h-4 w-4 mr-2" />
              Create Your First Org
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
          {/* Org sidebar */}
          <div className="space-y-2">
            {orgs.map((org) => (
              <button
                key={org.id}
                onClick={() => selectOrg(org)}
                className={`w-full text-left p-3 rounded-lg border transition-colors ${
                  selectedOrg?.id === org.id
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-primary/30"
                }`}
              >
                <p className="font-medium text-sm">{org.name}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{org.slug}</p>
              </button>
            ))}
          </div>

          {/* Members panel */}
          {selectedOrg && (
            <Card className="border-border/50">
              <CardHeader className="flex flex-row items-center justify-between pb-4">
                <div>
                  <CardTitle className="text-lg">{selectedOrg.name}</CardTitle>
                  <CardDescription>{members.length} member{members.length !== 1 ? "s" : ""}</CardDescription>
                </div>
                {isAdmin && (
                  <Dialog open={showInvite} onOpenChange={setShowInvite}>
                    <DialogTrigger asChild>
                      <Button size="sm">
                        <UserPlus className="h-4 w-4 mr-2" />
                        Invite
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Invite Member</DialogTitle>
                        <DialogDescription>Send an invitation to join {selectedOrg.name}.</DialogDescription>
                      </DialogHeader>
                      <Input
                        placeholder="Email address"
                        type="email"
                        value={inviteEmail}
                        onChange={(e) => setInviteEmail(e.target.value)}
                      />
                      <Select value={inviteRole} onValueChange={(v) => setInviteRole(v as OrgRole)}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="admin">Admin</SelectItem>
                          <SelectItem value="member">Member</SelectItem>
                          <SelectItem value="viewer">Viewer</SelectItem>
                        </SelectContent>
                      </Select>
                      <DialogFooter>
                        <Button variant="outline" onClick={() => setShowInvite(false)}>Cancel</Button>
                        <Button onClick={handleInvite} disabled={inviting || !inviteEmail.trim()}>
                          {inviting && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                          Send Invite
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                )}
              </CardHeader>
              <CardContent>
                {membersLoading ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                  </div>
                ) : (
                  <div className="space-y-3">
                    {members.map((member) => {
                      const RoleIcon = roleIcons[member.role];
                      const isCurrentUser = member.user_id === user!.id;
                      return (
                        <div
                          key={member.id}
                          className="flex items-center justify-between p-3 rounded-lg border border-border/50 bg-card/50"
                        >
                          <div className="flex items-center gap-3">
                            <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary">
                              {(member.display_name || "?")[0].toUpperCase()}
                            </div>
                            <div>
                              <p className="text-sm font-medium">
                                {member.display_name}
                                {isCurrentUser && <span className="text-xs text-muted-foreground ml-1">(you)</span>}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {isAdmin && !isCurrentUser && member.role !== "owner" ? (
                              <Select
                                value={member.role}
                                onValueChange={(v) => handleRoleChange(member.id, v as OrgRole)}
                              >
                                <SelectTrigger className="h-7 text-xs w-24">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="admin">Admin</SelectItem>
                                  <SelectItem value="member">Member</SelectItem>
                                  <SelectItem value="viewer">Viewer</SelectItem>
                                </SelectContent>
                              </Select>
                            ) : (
                              <Badge variant="outline" className={`text-xs ${roleColors[member.role]}`}>
                                <RoleIcon className="h-3 w-3 mr-1" />
                                {member.role}
                              </Badge>
                            )}
                            {isAdmin && !isCurrentUser && member.role !== "owner" && (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-destructive/70 hover:text-destructive"
                                onClick={() => handleRemoveMember(member.id)}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
