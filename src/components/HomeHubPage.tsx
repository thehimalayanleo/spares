import { useEffect, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import {
  ArrowLeft,
  CheckSquare,
  Play,
  Pause,
  RotateCcw,
  Square,
  Sun,
  Timer,
  Plus,
} from "lucide-react";
import { api } from "../../convex/_generated/api";
import type { EinkTask } from "./EinkDashboardPage";

const DEFAULT_HUB_TASKS: EinkTask[] = [
  { id: "h1", text: "Water basil in Skadis mason jar", done: false },
  { id: "h2", text: "Pick up olive oil & sourdough", done: false },
  { id: "h3", text: "Saved $229 reusing old iPad Mini", done: true },
];

function weatherLabel(code: number): string {
  if (code === 0) return "Clear";
  if (code <= 3) return "Partly Cloudy";
  if (code <= 48) return "Foggy";
  if (code <= 67) return "Rain";
  return "Breezy";
}

function HubConvexSync({
  slug,
  onSync,
}: {
  slug: string;
  onSync: (tasks: EinkTask[]) => void;
}) {
  const remote = useQuery(api.drawers.getDrawer, { slug });
  useEffect(() => {
    if (remote?.hubTasksJson) {
      try {
        const parsed = JSON.parse(remote.hubTasksJson) as EinkTask[];
        if (Array.isArray(parsed)) onSync(parsed);
      } catch {
        // Ignore malformed JSON
      }
    }
  }, [remote?.hubTasksJson, onSync]);
  return null;
}

function HubTaskList({
  slug,
  tasks,
  setTasks,
}: {
  slug: string;
  tasks: EinkTask[];
  setTasks: (t: EinkTask[]) => void;
}) {
  const saveTasks = useMutation(api.drawers.saveHubTasks);
  const [draft, setDraft] = useState("");

  const persist = (next: EinkTask[]) => {
    setTasks(next);
    void saveTasks({ slug, hubTasksJson: JSON.stringify(next) });
  };

  return (
    <div className="space-y-3">
      <ul className="space-y-2.5">
        {tasks.map((t) => (
          <li key={t.id}>
            <button
              onClick={() =>
                persist(tasks.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)))
              }
              className="w-full text-left flex items-center gap-2.5 text-sm font-medium text-[#f4f1ea] cursor-pointer hover:opacity-85"
            >
              {t.done ? (
                <CheckSquare className="w-4 h-4 text-[#52b788] shrink-0" />
              ) : (
                <Square className="w-4 h-4 text-[#94a3b8] shrink-0" />
              )}
              <span className={t.done ? "line-through opacity-55" : ""}>{t.text}</span>
            </button>
          </li>
        ))}
      </ul>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!draft.trim()) return;
          persist([...tasks, { id: `h-${Date.now()}`, text: draft.trim(), done: false }]);
          setDraft("");
        }}
        className="flex gap-2 pt-2 border-t border-white/10"
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Add kitchen or home item..."
          className="flex-1 bg-white/5 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder:text-white/40 focus:outline-none focus:border-[#d96b43]"
        />
        <button
          type="submit"
          className="px-2.5 py-1.5 rounded-lg bg-[#d96b43] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Add
        </button>
      </form>
    </div>
  );
}

export function HomeHubPage({
  slug,
  hasConvex,
  onExit,
}: {
  slug: string;
  hasConvex: boolean;
  onExit: () => void;
}) {
  const [now, setNow] = useState(() => new Date());
  const [weather, setWeather] = useState<{ tempF: number; desc: string } | null>(null);
  const [tasks, setTasks] = useState<EinkTask[]>(DEFAULT_HUB_TASKS);
  const [secondsLeft, setSecondsLeft] = useState(12 * 60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  useEffect(() => {
    const fetchWeather = (lat: number, lon: number) => {
      fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&temperature_unit=fahrenheit`
      )
        .then((r) => r.json())
        .then((d: { current?: { temperature_2m?: number; weather_code?: number } }) => {
          if (typeof d.current?.temperature_2m === "number") {
            setWeather({
              tempF: Math.round(d.current.temperature_2m),
              desc: weatherLabel(d.current.weather_code ?? 0),
            });
          }
        })
        .catch(() => {});
    };

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => fetchWeather(pos.coords.latitude, pos.coords.longitude),
        () => fetchWeather(37.7749, -122.4194),
        { timeout: 3000 }
      );
    } else {
      fetchWeather(37.7749, -122.4194);
    }
  }, []);

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div className="min-h-screen w-screen bg-[#14181f] text-[#f4f1ea] p-6 md:p-10 flex flex-col justify-between">
      {hasConvex && <HubConvexSync slug={slug} onSync={setTasks} />}

      <div className="max-w-4xl w-full mx-auto space-y-6">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-md bg-[#d96b43] flex items-center justify-center font-black text-xs">
              S
            </div>
            <span className="font-bold text-sm tracking-tight">Spares Home &amp; Kitchen Hub</span>
            <span className="text-[11px] font-mono text-white/50">#{slug}</span>
          </div>
          <button
            onClick={onExit}
            className="text-xs font-semibold text-white/80 hover:text-white inline-flex items-center gap-1 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Studio
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Clock + Weather Tile */}
          <div className="rounded-2xl bg-[#1e2430] border border-white/10 p-6 flex flex-col justify-between">
            <div className="text-xs font-mono uppercase tracking-wider text-white/50">
              {now.toLocaleDateString([], { weekday: "long", month: "short", day: "numeric" })}
            </div>
            <div className="text-6xl font-black tracking-tight my-4">
              {now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </div>
            <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#93c5fd]">
              <Sun className="w-4 h-4" />
              {weather ? `${weather.tempF}°F · ${weather.desc}` : "Live Weather · Open-Meteo"}
            </div>
          </div>

          {/* Interactive Kitchen / Focus Timer Tile */}
          <div className="rounded-2xl bg-[#1f2c27] border border-emerald-400/20 p-6 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider text-emerald-300/80 inline-flex items-center gap-1.5">
                <Timer className="w-3.5 h-3.5" /> Kitchen &amp; Focus Timer
              </span>
              <div className="flex gap-1">
                {[5, 12, 25].map((mins) => (
                  <button
                    key={mins}
                    onClick={() => {
                      setRunning(false);
                      setSecondsLeft(mins * 60);
                    }}
                    className="px-2 py-0.5 rounded-md bg-white/10 hover:bg-white/20 text-[11px] font-semibold cursor-pointer"
                  >
                    {mins}m
                  </button>
                ))}
              </div>
            </div>

            <div className="text-6xl font-mono font-black tracking-tight my-4">
              {mm}:{ss}
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setRunning((r) => !r)}
                className="flex-1 py-2 rounded-xl bg-[#2f7d5c] hover:bg-[#25654a] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {running ? "Pause" : "Start Timer"}
              </button>
              <button
                onClick={() => {
                  setRunning(false);
                  setSecondsLeft(12 * 60);
                }}
                className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white cursor-pointer"
                title="Reset timer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Live Convex-Synced Home List */}
          <div className="md:col-span-2 rounded-2xl bg-[#1e2430] border border-white/10 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider text-white/60">
                Live Synced Home &amp; Grocery List
              </span>
              <span className="text-[11px] font-mono text-emerald-400">CONVEX REALTIME</span>
            </div>
            {hasConvex ? (
              <HubTaskList slug={slug} tasks={tasks} setTasks={setTasks} />
            ) : (
              <div className="text-xs text-white/60">Connect Convex to sync tasks live.</div>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-4xl w-full mx-auto pt-6 text-center text-[11px] font-mono text-white/40">
        Open this URL on any spare iPad or tablet mounted to your IKEA Skadis wall · Zero extra purchases
      </div>
    </div>
  );
}
