import { useRef } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Download, X, Copy } from "lucide-react";
import { toast } from "sonner";

interface QrCodeModalProps {
  url: string;
  title?: string;
  onClose: () => void;
}

export default function QrCodeModal({ url, title, onClose }: QrCodeModalProps) {
  const svgRef = useRef<SVGSVGElement>(null);

  const downloadQr = () => {
    if (!svgRef.current) return;
    const svg = svgRef.current;
    const serializer = new XMLSerializer();
    const svgStr = serializer.serializeToString(svg);
    const canvas = document.createElement("canvas");
    const size = 512;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    const img = new Image();
    img.onload = () => {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, size, size);
      ctx.drawImage(img, 0, 0, size, size);
      const link = document.createElement("a");
      link.download = "glass-ai-session-qr.png";
      link.href = canvas.toDataURL("image/png");
      link.click();
      toast.success("QR code downloaded!");
    };
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgStr);
  };

  const copyUrl = () => {
    navigator.clipboard.writeText(url).then(
      () => toast.success("Link copied!"),
      () => toast.error("Failed to copy")
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative rounded-2xl border border-border bg-card p-8 shadow-2xl max-w-sm w-full mx-4"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <h2 className="text-base font-semibold text-foreground mb-1">Share via QR Code</h2>
        {title && (
          <p className="text-xs text-muted-foreground mb-6 truncate">"{title}"</p>
        )}

        <div className="flex justify-center mb-6">
          <div className="p-4 bg-white rounded-xl shadow-inner">
            <QRCodeSVG
              ref={svgRef}
              value={url}
              size={200}
              bgColor="#ffffff"
              fgColor="#0f172a"
              level="M"
              includeMargin={false}
            />
          </div>
        </div>

        <p className="text-[11px] text-muted-foreground text-center mb-4 truncate px-2">{url}</p>

        <div className="flex gap-2">
          <button
            onClick={copyUrl}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg bg-secondary/60 text-secondary-foreground text-sm font-medium hover:bg-secondary transition-colors"
          >
            <Copy className="w-4 h-4" />
            Copy Link
          </button>
          <button
            onClick={downloadQr}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors"
          >
            <Download className="w-4 h-4" />
            Download
          </button>
        </div>
      </div>
    </div>
  );
}
