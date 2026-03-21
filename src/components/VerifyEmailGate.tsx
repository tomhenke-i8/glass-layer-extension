import { useState, type ReactNode } from "react";
import { useEmailVerification } from "@/hooks/useEmailVerification";
import { useAuth } from "@/contexts/AuthContext";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Shield, Mail, CheckCircle2 } from "lucide-react";

interface Props {
  children: ReactNode;
  /** What feature needs verification — shown in the prompt */
  featureLabel?: string;
  /** If true, renders children but shows gate on interaction. If false, blocks render entirely */
  softGate?: boolean;
}

export function VerifyEmailGate({ children, featureLabel = "this feature", softGate = true }: Props) {
  const { user } = useAuth();
  const { isVerified, isLoading, sendCode, verifyCode, isSending, isVerifying } = useEmailVerification();
  const [showModal, setShowModal] = useState(false);
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);

  if (!user || isLoading) return null;
  if (isVerified) return <>{children}</>;

  const handleSendCode = () => {
    sendCode(undefined, {
      onSuccess: () => setCodeSent(true),
    });
  };

  const handleVerify = () => {
    if (code.length !== 6) return;
    verifyCode(code, {
      onSuccess: () => setShowModal(false),
    });
  };

  const gate = (
    <Dialog open={showModal} onOpenChange={setShowModal}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            <DialogTitle className="text-base">Verify your identity</DialogTitle>
          </div>
          <DialogDescription className="text-sm">
            To access {featureLabel}, we need to confirm your email address. This is a one-time step.
          </DialogDescription>
        </DialogHeader>

        {!codeSent ? (
          <div className="space-y-4 pt-2">
            <div className="flex items-center gap-2 rounded-lg bg-muted/50 p-3">
              <Mail className="h-4 w-4 text-muted-foreground shrink-0" />
              <p className="text-sm text-muted-foreground">
                We'll send a 6-digit code to <span className="font-medium text-foreground">{user.email}</span>
              </p>
            </div>
            <Button onClick={handleSendCode} disabled={isSending} className="w-full">
              {isSending ? "Sending…" : "Send verification code"}
            </Button>
          </div>
        ) : (
          <div className="space-y-4 pt-2">
            <div className="flex items-center gap-2 rounded-lg bg-primary/5 border border-primary/20 p-3">
              <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
              <p className="text-sm text-muted-foreground">
                Code sent to <span className="font-medium text-foreground">{user.email}</span>
              </p>
            </div>
            <Input
              placeholder="Enter 6-digit code"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              maxLength={6}
              className="text-center text-lg tracking-widest font-mono"
              autoFocus
            />
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={handleSendCode}
                disabled={isSending}
                className="flex-1"
              >
                {isSending ? "Resending…" : "Resend"}
              </Button>
              <Button
                onClick={handleVerify}
                disabled={code.length !== 6 || isVerifying}
                className="flex-1"
              >
                {isVerifying ? "Verifying…" : "Verify"}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );

  if (softGate) {
    return (
      <>
        <div onClick={() => setShowModal(true)} className="cursor-pointer">
          {children}
        </div>
        {gate}
      </>
    );
  }

  // Hard gate — show inline prompt instead of children
  return (
    <>
      <div className="flex flex-col items-center justify-center gap-4 py-12 px-4 text-center">
        <Shield className="h-10 w-10 text-primary" />
        <div className="space-y-1">
          <h3 className="text-lg font-semibold text-foreground">Verification required</h3>
          <p className="text-sm text-muted-foreground max-w-sm">
            Verify your email to access {featureLabel}. This is a one-time security step.
          </p>
        </div>
        <Button onClick={() => setShowModal(true)}>Verify my email</Button>
      </div>
      {gate}
    </>
  );
}
