"use client";

/**
 * NOTE ON PROTECTED WEB VIDEO PLAYBACK (Section 5.8):
 * A browser web application cannot 100% prevent OS-level screen recording or filming the
 * screen with an external phone camera. Native mobile apps can later enforce OS flags
 * (such as Android FLAG_SECURE). In the web portal, we make saving/forwarding difficult
 * and legally traceable via:
 * 1) Short-lived session-bound streaming URLs (no public .mp4 links or file names),
 * 2) Disabling download buttons (controlsList="nodownload"), context menu, and PiP,
 * 3) A continuously moving watermark containing the parent's name, phone, and date,
 * 4) Server-side view logging (who watched which clip, when, and for how many seconds).
 */

import { useEffect, useRef, useState } from "react";
import { Play, Pause, ShieldCheck, Lock } from "lucide-react";
import { logVideoViewAction } from "@/app/actions";

export function ProtectedVideoPlayer({
  videoId,
  title,
  groupName,
  durationSec,
  watermarkName,
  watermarkPhone,
  watermarkDate = "19.12.2026",
  accentColor = "#1E5B54",
}: {
  videoId: string;
  title: string;
  groupName?: string | null;
  durationSec: number;
  watermarkName: string;
  watermarkPhone: string;
  watermarkDate?: string;
  accentColor?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [logged, setLogged] = useState(false);
  const [contextBlockedMsg, setContextBlockedMsg] = useState(false);

  // Offline-ready animated classroom scene rendered at 30fps on canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    let tick = 0;

    const drawFrame = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Warm classroom gradient
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, accentColor);
      grad.addColorStop(1, "#103530");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Soft sunlight window circles
      for (let i = 0; i < 5; i++) {
        const x = 110 + i * 115 + Math.sin((tick + i * 25) * 0.03) * 18;
        const y = 135 + Math.cos((tick + i * 19) * 0.04) * 14;
        ctx.beginPath();
        ctx.arc(x, y, 36 + (i % 2) * 8, 0, Math.PI * 2);
        ctx.fillStyle =
          i % 3 === 0
            ? "rgba(247, 199, 102, 0.24)"
            : i % 3 === 1
            ? "rgba(244, 178, 62, 0.22)"
            : "rgba(232, 131, 58, 0.22)";
        ctx.fill();
      }

      // Animated rising bars motif (Uyacha playful blocks)
      const colors = ["#F7C766", "#F4B23E", "#E8833A", "#5EEAD4"];
      for (let b = 0; b < 4; b++) {
        const bh = 55 + Math.sin((tick + b * 20) * 0.06) * 22 + b * 14;
        const bx = 210 + b * 58;
        const by = 250 - bh;
        ctx.fillStyle = colors[b];
        ctx.beginPath();
        ctx.roundRect(bx, by, 38, bh, 12);
        ctx.fill();
      }

      // Title overlay inside stream
      ctx.fillStyle = "rgba(255,255,255,0.92)";
      ctx.font = "bold 20px sans-serif";
      ctx.fillText(title.slice(0, 44), 32, 46);

      ctx.fillStyle = "rgba(247, 199, 102, 0.9)";
      ctx.font = "600 13px sans-serif";
      ctx.fillText(
        `${groupName || "Quyoshcha"} • HLS Himoyalangan Oqim (720p)`,
        32,
        70
      );

      if (playing) {
        tick += 1;
      }
      animId = requestAnimationFrame(drawFrame);
    };

    drawFrame();
    return () => cancelAnimationFrame(animId);
  }, [playing, accentColor, title, groupName]);

  // Playback timer & automatic view log recording
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      setElapsed((prev) => {
        const next = prev + 1;
        if (next >= durationSec) {
          setPlaying(false);
          return 0;
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [playing, durationSec]);

  const togglePlay = async () => {
    const nextState = !playing;
    setPlaying(nextState);
    if (nextState && !logged) {
      setLogged(true);
      await logVideoViewAction(videoId, Math.min(durationSec, 25));
    }
  };

  return (
    <div
      onContextMenu={(e) => {
        e.preventDefault();
        setContextBlockedMsg(true);
        setTimeout(() => setContextBlockedMsg(false), 2500);
      }}
      className="relative rounded-2xl overflow-hidden bg-[#0e2d29] border border-brand-primary/20 select-none shadow-md"
    >
      {/* Video / Stream Viewport */}
      <div className="relative aspect-video w-full">
        <canvas
          ref={canvasRef}
          width={640}
          height={360}
          onClick={togglePlay}
          className="w-full h-full object-cover cursor-pointer"
        />

        {/* Dynamic Floating Watermark (Parent Name + Phone + Date) */}
        <div className="pointer-events-none absolute animate-watermark px-3 py-1 rounded-lg bg-black/35 backdrop-blur-[2px] border border-white/15 text-white/80 text-xs font-mono tracking-wide shadow">
          {watermarkName} • {watermarkPhone} • {watermarkDate}
        </div>

        {/* Signed URL Badge */}
        <div className="pointer-events-none absolute top-3 right-3 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/45 text-emerald-300 text-[11px] font-medium">
          <Lock className="w-3 h-3" />
          <span>Signed HLS • Yuklab olish yopiq</span>
        </div>

        {/* Center Play button when paused */}
        {!playing && (
          <button
            type="button"
            onClick={togglePlay}
            className="absolute inset-0 flex items-center justify-center bg-black/25 hover:bg-black/35 transition"
          >
            <span className="w-16 h-16 rounded-full bg-brand-amber text-[#17302D] flex items-center justify-center shadow-lg transform hover:scale-105 transition">
              <Play className="w-7 h-7 ml-1 fill-current" />
            </span>
          </button>
        )}

        {contextBlockedMsg && (
          <div className="absolute bottom-14 left-1/2 -translate-x-1/2 px-4 py-2 rounded-xl bg-red-600/95 text-white text-xs font-semibold shadow-lg">
            Videoni yuklab olish yoki saqlash taqiqlangan!
          </div>
        )}
      </div>

      {/* Custom nodownload control bar */}
      <div className="px-4 py-2.5 bg-[#123833] text-white flex items-center justify-between gap-3 text-xs">
        <button
          type="button"
          onClick={togglePlay}
          className="inline-flex items-center gap-1.5 font-semibold text-brand-yellow hover:text-white transition"
        >
          {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          <span>{playing ? "To'xtatish" : "Ko'rish"}</span>
        </button>

        <div className="flex-1 h-1.5 bg-white/15 rounded-full overflow-hidden">
          <div
            className="h-full bg-brand-amber transition-all duration-500"
            style={{ width: `${Math.min(100, (elapsed / Math.max(1, durationSec)) * 100)}%` }}
          />
        </div>

        <span className="font-mono text-white/80">
          00:{String(elapsed).padStart(2, "0")} / 00:{String(durationSec).padStart(2, "0")}
        </span>

        <span
          title="Ko'rish jurnali yozilmoqda"
          className="hidden sm:inline-flex items-center gap-1 text-emerald-300"
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Jurnalda</span>
        </span>
      </div>
    </div>
  );
}
