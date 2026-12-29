import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Camera, Grid3X3, Sun, CheckCircle2 } from "lucide-react";

export function WebcamStudioPage({
  onExit,
}: {
  onExit: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [camActive, setCamActive] = useState(false);
  const [camError, setCamError] = useState<string | null>(null);
  const [showGrid, setShowGrid] = useState(true);
  const [ringWarmth, setRingWarmth] = useState<"daylight" | "warm" | "cool">("warm");

  const startCamera = async () => {
    setCamError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setCamActive(true);
      }
    } catch {
      setCamError("Camera permission not granted — open this page on your spare iPhone or grant webcam access.");
    }
  };

  useEffect(() => {
    return () => {
      const stream = videoRef.current?.srcObject as MediaStream | null;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const ringBorderColor =
    ringWarmth === "warm"
      ? "border-[#ffe5b4] shadow-[0_0_90px_rgba(255,229,180,0.6)]"
      : ringWarmth === "cool"
      ? "border-[#dbeafe] shadow-[0_0_90px_rgba(219,234,254,0.6)]"
      : "border-white shadow-[0_0_90px_rgba(255,255,255,0.65)]";

  return (
    <div className="min-h-screen w-screen bg-[#0e1116] text-[#f5f2eb] p-6 md:p-10 flex flex-col justify-between">
      <div className="max-w-4xl w-full mx-auto space-y-5">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-md bg-[#3b6fd8] flex items-center justify-center font-black text-xs">
              S
            </div>
            <span className="font-bold text-sm tracking-tight">
              Spares Studio Webcam &amp; Ring-Light Guide
            </span>
          </div>
          <button
            onClick={onExit}
            className="text-xs font-semibold text-white/80 hover:text-white inline-flex items-center gap-1 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Studio
          </button>
        </div>

        {/* Softbox Ring-Light Frame + Live Camera Preview */}
        <div
          className={`relative aspect-video w-full rounded-3xl border-[14px] overflow-hidden bg-[#171c24] transition-all ${ringBorderColor}`}
        >
          <video
            ref={videoRef}
            playsInline
            muted
            className={`w-full h-full object-cover scale-x-[-1] ${camActive ? "block" : "hidden"}`}
          />

          {!camActive && (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center space-y-3">
              <Camera className="w-10 h-10 text-[#60a5fa]" />
              <div className="text-base font-bold">Turn Your Old iPhone Into a 4K Studio Webcam</div>
              <p className="text-xs text-white/65 max-w-md">
                Clip your spare phone onto your monitor bezel using the Spares .STL bracket, then preview framing &amp; softbox ring-light right here.
              </p>
              <button
                onClick={startCamera}
                className="px-4 py-2 rounded-full bg-[#3b6fd8] hover:bg-[#2f5ec2] text-white text-xs font-bold cursor-pointer"
              >
                Test Live Camera Framing
              </button>
              {camError && <div className="text-[11px] text-amber-300 max-w-md">{camError}</div>}
            </div>
          )}

          {showGrid && (
            <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
              {Array.from({ length: 9 }).map((_, idx) => (
                <div key={idx} className="border border-white/15" />
              ))}
            </div>
          )}
        </div>

        {/* Controls + Continuity Checklist */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white/5 border border-white/10 rounded-2xl p-4">
          <div className="flex items-center gap-2">
            <Sun className="w-4 h-4 text-amber-300" />
            <span className="text-xs font-semibold text-white/80">Ring-Light Tone:</span>
            {(["warm", "daylight", "cool"] as const).map((tone) => (
              <button
                key={tone}
                onClick={() => setRingWarmth(tone)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold capitalize cursor-pointer ${
                  ringWarmth === tone ? "bg-white text-[#111]" : "bg-white/10 text-white/75"
                }`}
              >
                {tone}
              </button>
            ))}
          </div>

          <button
            onClick={() => setShowGrid((g) => !g)}
            className={`px-3 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
              showGrid ? "bg-[#3b6fd8] text-white" : "bg-white/10 text-white/75"
            }`}
          >
            <Grid3X3 className="w-3.5 h-3.5" /> Rule of Thirds
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          {[
            "1. Clip your spare iPhone to the monitor top bezel with the Spares .STL mount.",
            "2. On iPhone: Settings → General → AirPlay & Continuity → Continuity Camera ON.",
            "3. In Zoom / Meet / Loom: select your iPhone camera — instant 4K portrait video ($199 saved).",
          ].map((step, i) => (
            <div
              key={i}
              className="p-3.5 rounded-xl bg-white/5 border border-white/10 text-white/80 flex items-start gap-2"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>{step}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="max-w-4xl w-full mx-auto pt-6 text-center text-[11px] font-mono text-white/40">
        Spares Same-Day Revival Mode · Zero new webcam purchases · $199 saved
      </div>
    </div>
  );
}
