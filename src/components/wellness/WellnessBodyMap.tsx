import { cn } from "@/lib/utils";

const BODY_PARTS = [
  { id: "head", label: "Head", top: "2%", left: "50%", w: "28%", h: "14%" },
  { id: "neck", label: "Neck", top: "16%", left: "50%", w: "14%", h: "5%" },
  { id: "left-shoulder", label: "L Shoulder", top: "21%", left: "28%", w: "16%", h: "8%" },
  { id: "right-shoulder", label: "R Shoulder", top: "21%", left: "72%", w: "16%", h: "8%" },
  { id: "chest", label: "Chest", top: "22%", left: "50%", w: "28%", h: "12%" },
  { id: "stomach", label: "Stomach", top: "35%", left: "50%", w: "24%", h: "12%" },
  { id: "left-arm", label: "L Arm", top: "30%", left: "18%", w: "12%", h: "22%" },
  { id: "right-arm", label: "R Arm", top: "30%", left: "82%", w: "12%", h: "22%" },
  { id: "left-hand", label: "L Hand", top: "53%", left: "14%", w: "10%", h: "8%" },
  { id: "right-hand", label: "R Hand", top: "53%", left: "86%", w: "10%", h: "8%" },
  { id: "hips", label: "Hips", top: "47%", left: "50%", w: "28%", h: "8%" },
  { id: "left-thigh", label: "L Thigh", top: "56%", left: "38%", w: "14%", h: "14%" },
  { id: "right-thigh", label: "R Thigh", top: "56%", left: "62%", w: "14%", h: "14%" },
  { id: "left-knee", label: "L Knee", top: "71%", left: "38%", w: "12%", h: "6%" },
  { id: "right-knee", label: "R Knee", top: "71%", left: "62%", w: "12%", h: "6%" },
  { id: "left-shin", label: "L Shin", top: "78%", left: "38%", w: "12%", h: "12%" },
  { id: "right-shin", label: "R Shin", top: "78%", left: "62%", w: "12%", h: "12%" },
  { id: "left-foot", label: "L Foot", top: "91%", left: "36%", w: "12%", h: "7%" },
  { id: "right-foot", label: "R Foot", top: "91%", left: "64%", w: "12%", h: "7%" },
  { id: "lower-back", label: "Lower Back", top: "41%", left: "50%", w: "22%", h: "7%" },
];

interface WellnessBodyMapProps {
  selected: string[];
  onToggle: (part: string) => void;
}

export function WellnessBodyMap({ selected, onToggle }: WellnessBodyMapProps) {
  return (
    <div className="relative mx-auto" style={{ width: "200px", height: "360px" }}>
      <svg viewBox="0 0 200 360" className="absolute inset-0 w-full h-full" fill="none" stroke="hsl(var(--muted-foreground))" strokeWidth="1.5" opacity="0.3">
        <ellipse cx="100" cy="30" rx="22" ry="26" />
        <rect x="92" y="56" width="16" height="14" rx="3" />
        <path d="M60 70 Q58 68 55 75 L48 130 Q46 145 55 160 L65 175 Q70 180 75 175 L80 170 H120 L125 175 Q130 180 135 175 L145 160 Q154 145 152 130 L145 75 Q142 68 140 70 Z" />
        <path d="M55 75 Q40 80 30 120 Q25 140 20 180 Q18 195 25 200" />
        <path d="M145 75 Q160 80 170 120 Q175 140 180 180 Q182 195 175 200" />
        <path d="M75 175 Q70 200 68 250 Q66 280 65 310 Q64 340 60 355" />
        <path d="M125 175 Q130 200 132 250 Q134 280 135 310 Q136 340 140 355" />
      </svg>

      {BODY_PARTS.map((part) => (
        <button
          key={part.id}
          onClick={() => onToggle(part.id)}
          title={part.label}
          className={cn(
            "absolute rounded-md border transition-all",
            selected.includes(part.id)
              ? "bg-destructive/30 border-destructive/50"
              : "bg-transparent border-transparent hover:bg-muted/40 hover:border-muted"
          )}
          style={{
            top: part.top,
            left: part.left,
            width: part.w,
            height: part.h,
            transform: "translate(-50%, 0)",
          }}
        />
      ))}

      {selected.length > 0 && (
        <div className="absolute -right-2 top-0 translate-x-full pl-3 space-y-1">
          {selected.map((id) => {
            const part = BODY_PARTS.find((p) => p.id === id);
            return part ? (
              <span key={id} className="block text-[10px] font-medium text-destructive bg-destructive/10 rounded px-1.5 py-0.5">
                {part.label}
              </span>
            ) : null;
          })}
        </div>
      )}
    </div>
  );
}
