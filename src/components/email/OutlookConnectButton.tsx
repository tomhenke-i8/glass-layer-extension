import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

// Microsoft Outlook icon as inline SVG
function OutlookIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M7.88 12.04q0 .45-.11.87-.1.41-.33.74-.22.33-.58.52-.37.2-.87.2t-.85-.2q-.35-.21-.57-.55-.22-.33-.33-.75-.1-.42-.1-.86t.1-.87q.1-.43.34-.76.22-.34.57-.54.36-.2.87-.2t.86.2q.35.21.57.55.22.34.33.75.1.43.1.9zm-1.98-.09q0-.3-.04-.58-.04-.28-.12-.5-.08-.22-.21-.37-.14-.15-.33-.15-.2 0-.34.15-.14.15-.22.38-.08.22-.12.5-.04.28-.04.57 0 .28.04.56.04.28.12.49.08.22.22.37.14.14.33.14.2 0 .34-.15.13-.14.21-.37.08-.22.12-.5.04-.28.04-.56zM24 12v9.38q0 .46-.33.8-.33.32-.8.32H7.13q-.46 0-.8-.33-.32-.33-.32-.8V18H1q-.41 0-.7-.3-.3-.29-.3-.7V7q0-.41.3-.7Q.58 6 1 6h6.01V2.62q0-.46.33-.8.33-.32.8-.32h15.03q.46 0 .8.33.32.33.32.8V12zM7.01 13.5h2.28q.46 0 .8.33.32.33.32.8v3.22q0 .14.01.28.02.15.05.29L7.01 21.1V13.5zm5.99-2.98q0-.57-.19-1.02-.19-.46-.52-.78-.34-.32-.79-.5-.45-.16-.98-.16-.53 0-.98.16-.44.18-.79.5-.34.32-.53.78-.19.46-.19 1.02 0 .56.2 1.02.19.46.53.78.34.32.78.5.45.18.98.18.53 0 .98-.18.45-.18.79-.5.34-.32.53-.78.19-.46.19-1.02zM24 12V2.62q0-.14-.09-.23-.1-.1-.24-.1H7.46q-.14 0-.23.1-.1.09-.1.23V6h5.88q.54 0 .98.17.45.17.79.5.34.32.53.78.2.46.2 1.03 0 .57-.2 1.02-.19.46-.53.79-.34.32-.79.5-.44.17-.98.17H7.13v5.38q0 .14.09.24.1.09.24.09h7.38V14.2q0-.46.33-.8.33-.32.8-.32h7.4v-.7q0-.14-.1-.23-.09-.1-.24-.1H16.7q-.14 0-.23-.09-.1-.09-.1-.23V12z" />
    </svg>
  );
}

export default function OutlookConnectButton() {
  const [loading, setLoading] = useState(false);

  const handleConnect = async () => {
    setLoading(true);
    try {
      const redirectUri = `${window.location.origin}/settings?outlook_callback=true`;

      const { data, error } = await supabase.functions.invoke("outlook-oauth", {
        body: { action: "authorize", redirect_uri: redirectUri },
      });

      if (error || !data?.auth_url) {
        toast.error(data?.error || "Failed to start Outlook connection");
        return;
      }

      window.location.href = data.auth_url;
    } catch (err: any) {
      toast.error(err.message || "Connection failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      size="sm"
      onClick={handleConnect}
      disabled={loading}
      className="gap-1.5"
    >
      {loading ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <OutlookIcon className="h-3.5 w-3.5" />
      )}
      {loading ? "Connecting..." : "Connect Outlook"}
    </Button>
  );
}
