import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export function useEmailVerification() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: isVerified = false, isLoading } = useQuery({
    queryKey: ["identity_verified", user?.id],
    queryFn: async () => {
      if (!user) return false;
      const { data } = await supabase
        .from("profiles")
        .select("identity_verified")
        .eq("user_id", user.id)
        .maybeSingle();
      return data?.identity_verified ?? false;
    },
    enabled: !!user,
  });

  const sendCode = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke("send-verification-code");
      if (error) throw error;
      return data;
    },
    onSuccess: () => toast.success("Verification code sent to your email"),
    onError: (err: Error) => toast.error(err.message || "Failed to send code"),
  });

  const verifyCode = useMutation({
    mutationFn: async (code: string) => {
      const { data, error } = await supabase.functions.invoke("send-verification-code", {
        body: { action: "verify", code },
      });
      if (error) throw error;
      if (!data?.verified) throw new Error("Invalid or expired code");
      return data;
    },
    onSuccess: () => {
      toast.success("Identity verified!");
      queryClient.invalidateQueries({ queryKey: ["identity_verified"] });
    },
    onError: (err: Error) => toast.error(err.message || "Verification failed"),
  });

  return {
    isVerified,
    isLoading,
    sendCode: sendCode.mutate,
    verifyCode: verifyCode.mutate,
    isSending: sendCode.isPending,
    isVerifying: verifyCode.isPending,
  };
}
