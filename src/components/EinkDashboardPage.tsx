import { useEffect, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { ArrowLeft, BatteryCharging, CheckSquare, Plus, Square, Sun } from "lucide-react";
import { api } from "../../convex/_generated/api";

export interface EinkTask {
  id: string;
  text: string;
  done: boolean;
}

const FALLBACK_TASKS: EinkTask[] = [
  { id: "t1", text: "Export 1:1 mm .STL connector", done: true },
  { id: "t2", text: "Mount spare Kindle on desk edge", done: false },
  { id: "t3", text: "Zero e-waste · $249 saved", done: false },
];

function weatherLabel(code: number): string {
  if (code === 0) return "Clear Sky";
  if (code <= 3) return "Partly Cloudy";
  if (code <= 48) return "Foggy";
  if (code <= 67) return "Rain";
  if (code <= 77) return "Snow";
  return "Windy";
}

function EinkConvexSync({
  slug,
  onSync,
}: {
  slug: string;
  onSync: (tasks: EinkTask[]) => void;
}) {
  const remote = useQuery(api.drawers.getDrawer, { slug });
  useEffect(() => {
    if (remote?.einkTasksJson) {
      try {
        const parsed = JSON.parse(remote.einkTasksJson) as EinkTask[];
        if (Array.isArray(parsed)) onSync(parsed);
      } catch {
        // Ignore malformed JSON
      }
    }
  }, [remote?.einkTasksJson, onSync]);
  return null;
}

function EinkConvexTaskEditor({
  slug,
  tasks,
  setTasks,
}: {
  slug: string;
  tasks: EinkTask[];
  setTasks: (next: EinkTask[]) => void;
}) {
  const saveTasks = useMutation(api.drawers.saveEinkTasks);
  const [draft, setDraft] = useState("");

  const persist = (next: EinkTask[]) => {
    setTasks(next);
    void saveTasks({ slug, einkTasksJson: JSON.stringify(next) });
  };

  return (
    <div className="space-y-4">
      <ul className="space-y-3">
        {tasks.map((t) => (
          <li key={t.id}>
            <button
              onClick={() =>
                persist(tasks.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)))
              }
              className="w-full text-left flex items-center gap-3 text-lg font-semibold cursor-pointer hover:opacity-80"
            >
              {t.done ? (
                <CheckSquare className="w-5 h-5 shrink-0" />
              ) : (
                <Square className="w-5 h-5 shrink-0" />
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
          persist([...tasks, { id: `t-${Date.now()}`, text: draft.trim(), done: false }]);
          setDraft("");
        }}
        className="flex gap-2 pt-2 border-t border-[#181a1d]/25"
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Add focus task (syncs live to Kindle)..."
          className="flex-1 bg-transparent border-b-2 border-[#181a1d]/60 py-1.5 text-sm placeholder:text-[#181a1d]/45 focus:outline-none focus:border-[#181a1d]"
        />
        <button
          type="submit"
          className="px-3 py-1.5 bg-[#181a1d] text-[#e8e6dd] text-xs font-bold uppercase tracking-wider rounded-md inline-flex items-center gap-1 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Add
        </button>
      </form>
    </div>
  );
}

export function EinkDashboardPage({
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
  const [tasks, setTasks] = useState<EinkTask[]>(FALLBACK_TASKS);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(id);
  }, []);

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

  const timeStr = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const dateStr = now.toLocaleDateString([], {
    weekday: "long",
    month: "short",
    day: "numeric",
  });

  return (
    <div className="min-h-screen w-screen bg-[#e8e6dd] text-[#181a1d] flex flex-col justify-between p-6 md:p-12">
      {hasConvex && <EinkConvexSync slug={slug} onSync={setTasks} />}

      <div className="max-w-xl w-full mx-auto space-y-8">
        <div className="flex items-center justify-between border-b-2 border-[#181a1d] pb-3 font-mono text-xs uppercase tracking-widest">
          <span>{dateStr}</span>
          <button
            onClick={onExit}
            className="inline-flex items-center gap-1 font-bold hover:underline cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Spares Studio
          </button>
        </div>

        <div className="space-y-4">
          <div className="text-7xl md:text-8xl font-black tracking-tight leading-none">
            {timeStr}
          </div>
          <div className="inline-flex items-center gap-2.5 px-4 py-2 border-2 border-[#181a1d] rounded-xl text-base font-bold">
            <Sun className="w-5 h-5" />
            {weather ? `${weather.tempF}°F · ${weather.desc}` : "Live Weather · Open-Meteo"}
          </div>
        </div>

        <div className="border-t-2 border-[#181a1d] pt-6 space-y-4">
          <div className="text-xs font-mono font-bold uppercase tracking-widest">
            Today&apos;s Focus · Drawer #{slug}
          </div>
          {hasConvex ? (
            <EinkConvexTaskEditor slug={slug} tasks={tasks} setTasks={setTasks} />
          ) : (
            <ul className="space-y-3">
              {tasks.map((t) => (
                <li key={t.id} className="text-lg font-semibold">
                  {t.done ? "[x] " : "[ ] "}
                  {t.text}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="max-w-xl w-full mx-auto pt-8 border-t border-[#181a1d]/30 flex items-center justify-between font-mono text-xs text-[#181a1d]/75">
        <span className="inline-flex items-center gap-1.5">
          <BatteryCharging className="w-4 h-4" /> Spares E-Ink Mode · Open this URL on any Kindle or phone
        </span>
        <span>LIVE CONVEX SYNC</span>
      </div>
    </div>
  );
}
