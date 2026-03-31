import { useState, useCallback } from "react";
import { useConversation } from "@elevenlabs/react";
import { Mic, MicOff, Volume2, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface VoiceAgentProps {
  agentId: string;
  onTranscript?: (text: string, role: "user" | "agent") => void;
}

export default function VoiceAgent({ agentId, onTranscript }: VoiceAgentProps) {
  const [isConnecting, setIsConnecting] = useState(false);

  const conversation = useConversation({
    onConnect: () => {
      toast.success("Voice agent connected — start speaking!");
    },
    onDisconnect: () => {
      toast.info("Voice session ended");
    },
    onMessage: (message: any) => {
      if (message?.type === "user_transcript" && onTranscript) {
        onTranscript(
          message.user_transcription_event?.user_transcript ?? "",
          "user"
        );
      }
      if (message?.type === "agent_response" && onTranscript) {
        onTranscript(
          message.agent_response_event?.agent_response ?? "",
          "agent"
        );
      }
    },
    onError: (error) => {
      console.error("Voice agent error:", error);
      // Auto-reconnect on token expiry
      if (error?.message?.includes("401") || error?.message?.includes("expired")) {
        toast.info("Refreshing voice session…");
        startConversation();
        return;
      }
      toast.error("Voice connection error — please try again.");
    },
  });

  const startConversation = useCallback(async () => {
    setIsConnecting(true);
    try {
      await navigator.mediaDevices.getUserMedia({ audio: true });

      const { data, error } = await supabase.functions.invoke(
        "elevenlabs-conversation-token",
        { body: { agentId } }
      );

      if (error || !data?.signed_url) {
        throw new Error(error?.message || "No signed URL received");
      }

      await conversation.startSession({
        signedUrl: data.signed_url,
      });
    } catch (err: any) {
      console.error("Failed to start voice:", err);
      toast.error(err.message || "Could not start voice agent");
    } finally {
      setIsConnecting(false);
    }
  }, [conversation, agentId]);

  const stopConversation = useCallback(async () => {
    await conversation.endSession();
  }, [conversation]);

  const isConnected = conversation.status === "connected";

  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-center justify-between mb-3">
        <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Voice Companion
        </h4>
        {isConnected && (
          <div className="flex items-center gap-1.5">
            {conversation.isSpeaking ? (
              <Volume2 className="w-3.5 h-3.5 text-primary animate-pulse" />
            ) : (
              <Mic className="w-3.5 h-3.5 text-primary animate-pulse" />
            )}
            <span className="text-[10px] text-primary font-medium">
              {conversation.isSpeaking ? "Speaking…" : "Listening…"}
            </span>
          </div>
        )}
      </div>

      <p className="text-xs text-muted-foreground mb-3">
        Speak your goal aloud — the AI companion will guide you in real time.
      </p>

      {!isConnected ? (
        <button
          onClick={startConversation}
          disabled={isConnecting}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors disabled:opacity-50"
        >
          {isConnecting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Connecting…
            </>
          ) : (
            <>
              <Mic className="w-4 h-4" />
              Start Voice Session
            </>
          )}
        </button>
      ) : (
        <button
          onClick={stopConversation}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-destructive/10 text-destructive text-sm font-semibold hover:bg-destructive/20 transition-colors"
        >
          <MicOff className="w-4 h-4" />
          End Voice Session
        </button>
      )}
    </div>
  );
}
