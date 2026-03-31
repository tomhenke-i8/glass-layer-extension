import { AlertTriangle } from "lucide-react";

export function JourneyDisclaimer({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <p className="text-[10px] text-muted-foreground/60 text-center px-4">
        <AlertTriangle className="inline h-3 w-3 mr-1 -mt-0.5" />
        Personal documentation tool only. Not medical advice. Always consult your care team.
      </p>
    );
  }

  return (
    <div className="rounded-lg border border-warning/20 bg-warning/5 px-3 py-2.5 text-xs text-warning">
      <div className="flex items-start gap-2">
        <AlertTriangle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
        <p className="leading-relaxed">
          <strong>Important:</strong> This is your personal documentation tool only. Not medical advice,
          diagnosis, or treatment. Always consult your doctor or care team. Journey Companion — Glass AI™
          is not a healthcare provider.
        </p>
      </div>
    </div>
  );
}
