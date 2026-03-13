/**
 * Video renderer — ported from StoryCoPilot Creative Hub.
 * Renders storyboard frames into a WebM video using Canvas + MediaRecorder.
 */

export interface VideoFrame {
  scene_number: number;
  title: string | null;
  description: string | null;
  dialogue: string | null;
  image_url: string | null;
  duration_seconds: number;
}

export async function renderVideoFromFrames(
  frames: VideoFrame[],
  options: {
    width?: number;
    height?: number;
    onProgress?: (percent: number) => void;
  } = {}
): Promise<Blob> {
  const { width = 1280, height = 720, onProgress } = options;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;

  // Preload all images
  const images: (HTMLImageElement | null)[] = await Promise.all(
    frames.map(
      (f) =>
        new Promise<HTMLImageElement | null>((resolve) => {
          if (!f.image_url) return resolve(null);
          const img = new Image();
          img.crossOrigin = "anonymous";
          img.onload = () => resolve(img);
          img.onerror = () => resolve(null);
          img.src = f.image_url;
        })
    )
  );

  const stream = canvas.captureStream(30);
  const mediaRecorder = new MediaRecorder(stream, {
    mimeType: "video/webm;codecs=vp9",
    videoBitsPerSecond: 2500000,
  });

  const chunks: BlobPart[] = [];
  mediaRecorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  return new Promise((resolve, reject) => {
    mediaRecorder.onerror = reject;
    mediaRecorder.onstop = () => {
      resolve(new Blob(chunks, { type: "video/webm" }));
    };

    mediaRecorder.start();

    let currentFrame = 0;
    const totalFrames = frames.length;

    const drawFrame = (frameIndex: number) => {
      const frame = frames[frameIndex];
      const img = images[frameIndex];

      ctx.fillStyle = "#0a0a0a";
      ctx.fillRect(0, 0, width, height);

      if (img) {
        const scale = Math.max(width / img.width, height / img.height);
        const sw = img.width * scale;
        const sh = img.height * scale;
        ctx.drawImage(img, (width - sw) / 2, (height - sh) / 2, sw, sh);
      } else {
        ctx.fillStyle = "#1a1a2e";
        ctx.fillRect(0, 0, width, height);
        ctx.fillStyle = "#444";
        ctx.font = "bold 48px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`Scene ${frame.scene_number}`, width / 2, height / 2);
      }

      // Gradient overlay
      const grad = ctx.createLinearGradient(0, height * 0.6, 0, height);
      grad.addColorStop(0, "rgba(0,0,0,0)");
      grad.addColorStop(1, "rgba(0,0,0,0.85)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      if (frame.title) {
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 28px sans-serif";
        ctx.textAlign = "left";
        ctx.fillText(frame.title, 40, height - 80);
      }

      if (frame.dialogue) {
        ctx.fillStyle = "#d4a843";
        ctx.font = "italic 20px sans-serif";
        ctx.textAlign = "left";
        ctx.fillText(`"${frame.dialogue}"`, 40, height - 45);
      }

      ctx.fillStyle = "rgba(255,255,255,0.5)";
      ctx.font = "14px monospace";
      ctx.textAlign = "right";
      ctx.fillText(`${frameIndex + 1} / ${totalFrames}`, width - 20, 30);
    };

    const renderNextFrame = () => {
      if (currentFrame >= totalFrames) {
        mediaRecorder.stop();
        return;
      }

      const frame = frames[currentFrame];
      const durationMs = (frame.duration_seconds || 3) * 1000;
      const fps = 30;
      const totalTicks = Math.floor((durationMs / 1000) * fps);

      let tick = 0;
      const interval = setInterval(() => {
        drawFrame(currentFrame);
        tick++;
        if (tick >= totalTicks) {
          clearInterval(interval);
          currentFrame++;
          onProgress?.(Math.round((currentFrame / totalFrames) * 100));
          setTimeout(renderNextFrame, 100);
        }
      }, 1000 / fps);
    };

    renderNextFrame();
  });
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
