import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface Project {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  project_type: string;
  status: string;
  cover_image_url: string | null;
  theme_config: any;
  settings: any;
  questions: any;
  invite_message: string | null;
  invite_subject: string | null;
  due_date: string | null;
  launched_at: string | null;
  completed_at: string | null;
  participant_count: number;
  response_count: number;
  share_slug: string | null;
  allow_peer_sharing: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProjectParticipant {
  id: string;
  project_id: string;
  user_id: string | null;
  name: string;
  email: string | null;
  phone: string | null;
  role: string;
  status: string;
  invited_at: string | null;
  responded_at: string | null;
  last_activity_at: string | null;
  contribution_data: any;
  metadata: any;
  reminder_count: number;
  last_reminded_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectMessage {
  id: string;
  project_id: string;
  sender_id: string | null;
  sender_name: string | null;
  recipient_id: string | null;
  channel: string;
  message_type: string;
  subject: string | null;
  body: string;
  sent_at: string | null;
  read_at: string | null;
  metadata: any;
  created_at: string;
}

export function useProjects() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const projectsQuery = useQuery({
    queryKey: ["projects", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("projects" as any)
        .select("*")
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return (data || []) as unknown as Project[];
    },
    enabled: !!user,
  });

  const createProject = useMutation({
    mutationFn: async (project: Partial<Project>) => {
      if (!user) throw new Error("Not authenticated");
      const { data, error } = await supabase
        .from("projects" as any)
        .insert({ user_id: user.id, ...project } as any)
        .select()
        .single();
      if (error) throw error;
      return data as unknown as Project;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["projects"] }),
  });

  const updateProject = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Project> & { id: string }) => {
      const { error } = await supabase
        .from("projects" as any)
        .update(updates as any)
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["projects"] }),
  });

  return {
    projects: projectsQuery.data || [],
    isLoading: projectsQuery.isLoading,
    createProject,
    updateProject,
  };
}

export function useProjectDetail(projectId: string | undefined) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const projectQuery = useQuery({
    queryKey: ["project", projectId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("projects" as any)
        .select("*")
        .eq("id", projectId!)
        .single();
      if (error) throw error;
      return data as unknown as Project;
    },
    enabled: !!user && !!projectId,
  });

  const participantsQuery = useQuery({
    queryKey: ["project_participants", projectId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("project_participants" as any)
        .select("*")
        .eq("project_id", projectId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []) as unknown as ProjectParticipant[];
    },
    enabled: !!user && !!projectId,
  });

  const messagesQuery = useQuery({
    queryKey: ["project_messages", projectId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("project_messages" as any)
        .select("*")
        .eq("project_id", projectId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []) as unknown as ProjectMessage[];
    },
    enabled: !!user && !!projectId,
  });

  const addParticipant = useMutation({
    mutationFn: async (participant: Partial<ProjectParticipant>) => {
      const { data, error } = await supabase
        .from("project_participants" as any)
        .insert({ project_id: projectId, ...participant } as any)
        .select()
        .single();
      if (error) throw error;
      // Update participant count
      await supabase.from("projects" as any).update({
        participant_count: (participantsQuery.data?.length || 0) + 1,
      } as any).eq("id", projectId!);
      return data as unknown as ProjectParticipant;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["project_participants", projectId] });
      queryClient.invalidateQueries({ queryKey: ["project", projectId] });
    },
  });

  const sendMessage = useMutation({
    mutationFn: async (message: Partial<ProjectMessage>) => {
      const { data, error } = await supabase
        .from("project_messages" as any)
        .insert({ project_id: projectId, sender_id: user?.id, ...message } as any)
        .select()
        .single();
      if (error) throw error;
      return data as unknown as ProjectMessage;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["project_messages", projectId] }),
  });

  const removeParticipant = useMutation({
    mutationFn: async (participantId: string) => {
      const { error } = await supabase
        .from("project_participants" as any)
        .update({ status: "removed" } as any)
        .eq("id", participantId);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["project_participants", projectId] }),
  });

  return {
    project: projectQuery.data,
    participants: participantsQuery.data || [],
    messages: messagesQuery.data || [],
    isLoading: projectQuery.isLoading,
    addParticipant,
    sendMessage,
    removeParticipant,
  };
}
