import React, { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "../../hooks/useAuth";
import { getSchedules } from "../../services/schedulesService";
import sessionsService from "../../services/sessionsService";

const DIAS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const DIAS_SEMANA = [1, 2, 3, 4, 5, 6];

const DIA_COLOR = {
    1: { bg: "from-blue-500 to-blue-600",       ring: "ring-blue-400" },
    2: { bg: "from-violet-500 to-purple-600",    ring: "ring-violet-400" },
    3: { bg: "from-amber-500 to-orange-600",     ring: "ring-amber-400" },
    4: { bg: "from-rose-500 to-pink-600",        ring: "ring-rose-400" },
    5: { bg: "from-emerald-500 to-teal-600",     ring: "ring-emerald-400" },
    6: { bg: "from-sky-500 to-cyan-600",         ring: "ring-sky-400" },
    0: { bg: "from-slate-400 to-slate-500",      ring: "ring-slate-400" },
};

const classRelativeTime = (startTime, endTime) => {
    if (!startTime || !endTime) return null;
    const toMins = (t) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
    const now = new Date();
    const nowMins = now.getHours() * 60 + now.getMinutes();
    const start = toMins(startTime);
    const end   = toMins(endTime);
    if (nowMins < start) {
        const diff = start - nowMins;
        if (diff < 60) return { label: `En ${diff} min`, color: "text-amber-600", urgent: diff <= 15 };
        return { label: `En ${Math.floor(diff / 60)}h ${diff % 60}min`, color: "text-slate-500 dark:text-neutro-400", urgent: false };
    }
    if (nowMins <= end) return { label: "En curso", color: "text-emerald-600", urgent: false, live: true };
    return { label: "Finalizada", color: "text-slate-400 dark:text-neutro-500", urgent: false, done: true };
};

const todayDow = new Date().getDay();

const MiHorarioMaestro = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [schedules, setSchedules] = useState([]);
    const [todaySessions, setTodaySessions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [now, setNow] = useState(new Date());

    useEffect(() => {
        const t = setInterval(() => setNow(new Date()), 60_000);
        return () => clearInterval(t);
    }, []);

    useEffect(() => {
        Promise.all([
            getSchedules(),
            sessionsService.getTodaySessions(),
        ])
            .then(([scheds, sessions]) => {
                setSchedules(Array.isArray(scheds) ? scheds : []);
                setTodaySessions(Array.isArray(sessions) ? sessions : []);
            })
            .catch(() => { setSchedules([]); setTodaySessions([]); })
            .finally(() => setLoading(false));
    }, []);

    const porDia = useMemo(() => {
        const map = {};
        for (const s of schedules) {
            const d = s.dayOfWeek ?? 0;
            if (!map[d]) map[d] = [];
            map[d].push(s);
        }
        for (const d in map) map[d].sort((a, b) => (a.startTime ?? "").localeCompare(b.startTime ?? ""));
        return map;
    }, [schedules]);

    const sessionMap = useMemo(() => {
        const m = {};
        for (const s of todaySessions) {
            const gId = s.groupId?._id ?? s.groupId;
            if (gId) m[gId] = s;
        }
        return m;
    }, [todaySessions]);

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="loading-spinner" />
            </div>
        );
    }

    const hasSched = schedules.length > 0;
    const nowStr = now.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" });

    return (
        <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="space-y-6"
        >
            <div className="flex items-end justify-between flex-wrap gap-2">
                <div>
                    <h2 className="text-2xl font-bold text-slate-900">Mi Horario</h2>
                    <p className="text-sm text-slate-500 dark:text-neutro-400 mt-0.5">
                        Horario semanal de clases — hoy es <strong>{DIAS[todayDow]}</strong>
                    </p>
                </div>
                <div className="flex items-center gap-2 text-sm text-slate-400 dark:text-neutro-500">
                    <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
                    {nowStr}
                </div>
            </div>

            {todaySessions.length > 0 && (
                <div className="rounded-2xl bg-gradient-to-r from-esmeralda-600 to-teal-700 p-5 text-white shadow-lg shadow-success/25 space-y-3">
                    <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-white/60 animate-pulse" />
                        <p className="text-xs font-semibold uppercase tracking-widest text-white/70">Clases de hoy</p>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                        {todaySessions.map((sess) => {
                            const materia = sess.subjectId ?? {};
                            const grupo = sess.groupId ?? {};
                            const isLive = sess.status === "in-progress";
                            const isDone = sess.status === "completed";
                            const rel = classRelativeTime(sess.startTime, sess.endTime);
                            return (
                                <motion.button
                                    key={sess._id}
                                    whileHover={{ scale: isDone ? 1 : 1.01 }}
                                    whileTap={{ scale: 0.98 }}
                                    onClick={() => !isDone && navigate(`/clase-en-vivo/${sess._id}`)}
                                    disabled={isDone}
                                    className={`flex items-center gap-3 rounded-xl px-4 py-3 text-left transition w-full ${
                                        isDone ? "bg-white/5 opacity-60 cursor-default" :
                                        isLive ? "bg-white/20 hover:bg-white/30 ring-1 ring-white/40" :
                                        "bg-white/10 hover:bg-white/20"
                                    }`}
                                >
                                    <div className="flex-1 min-w-0">
                                        <p className="font-bold truncate">{materia.name ?? grupo.groupCode ?? "Clase"}</p>
                                        <p className="text-xs text-white/70 mt-0.5">{sess.startTime} – {sess.endTime} &nbsp;·&nbsp; {sess.classroom}</p>
                                        <p className="text-xs mt-1 font-semibold">
                                            {isDone ? "✅ Finalizada" : isLive ? "🟢 En progreso" : `⏰ ${rel?.label ?? "Programada"}`}
                                        </p>
                                    </div>
                                    {!isDone && (
                                        <div className={`flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                                            isLive
                                                ? "bg-white text-success shadow-md"
                                                : rel?.urgent
                                                ? "bg-amber-400 text-white animate-pulse"
                                                : "bg-white/20 text-white border border-white/30"
                                        }`}>
                                            {isLive ? "▶ Continuar" : "▶ Iniciar"}
                                        </div>
                                    )}
                                </motion.button>
                            );
                        })}
                    </div>
                </div>
            )}

            {!hasSched ? (
                <div className="flex flex-col items-center py-16 gap-3 text-center">
                    <span className="text-5xl">📅</span>
                    <p className="font-semibold text-slate-700 dark:text-neutro-200">Sin horario asignado</p>
                    <p className="text-sm text-slate-400 dark:text-neutro-500">Pide al coordinador que asigne tus grupos</p>
                </div>
            ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {DIAS_SEMANA.filter((d) => porDia[d]?.length > 0).map((dow) => {
                        const isToday = dow === todayDow;
                        const items = porDia[dow] ?? [];
                        const colors = DIA_COLOR[dow];
                        return (
                            <motion.div
                                key={dow}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className={`tarjeta-suave overflow-hidden ${isToday ? `ring-2 ${colors.ring}` : ""}`}
                            >
                                <div className={`bg-gradient-to-r ${colors.bg} px-4 py-3 flex items-center justify-between`}>
                                    <div className="flex items-center gap-2">
                                        {isToday && <span className="w-2 h-2 rounded-full bg-white animate-pulse" />}
                                        <h3 className="font-bold text-white">{DIAS[dow]}</h3>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs text-white/70">{items.length} clase{items.length !== 1 ? "s" : ""}</span>
                                        {isToday && (
                                            <span className="text-xs bg-white/25 text-white font-semibold rounded-full px-2.5 py-0.5">Hoy</span>
                                        )}
                                    </div>
                                </div>

                                <ul className="divide-y divide-slate-100">
                                    {items.map((h, i) => {
                                        const grupo = h.groupId ?? {};
                                        const materia = h.subjectId ?? {};
                                        const groupIdStr = grupo._id ?? h.groupId;
                                        const sess = sessionMap[groupIdStr];
                                        const rel = isToday ? classRelativeTime(h.startTime, h.endTime) : null;
                                        const isLive = rel?.live;
                                        const isDone = sess?.status === "completed" || rel?.done;
                                        return (
                                            <li
                                                key={h._id ?? i}
                                                className={`px-4 py-3 space-y-1 ${isLive ? "bg-success/50" : ""}`}
                                            >
                                                <div className="flex items-start justify-between gap-2">
                                                    <p className="text-sm font-semibold text-slate-900 leading-snug">
                                                        {materia.name ?? grupo.groupCode ?? "Materia"}
                                                    </p>
                                                    {rel && !isDone && (
                                                        <span className={`text-[10px] font-bold flex-shrink-0 mt-0.5 ${rel.color} ${rel.urgent ? "animate-pulse" : ""}`}>
                                                            {rel.label}
                                                        </span>
                                                    )}
                                                    {isDone && (
                                                        <span className="text-[10px] text-slate-400 dark:text-neutro-500 flex-shrink-0 mt-0.5">Finalizada</span>
                                                    )}
                                                </div>

                                                <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-neutro-400">
                                                    <span>🕐 {h.startTime} – {h.endTime}</span>
                                                </div>

                                                <div className="flex items-center gap-3 flex-wrap">
                                                    {h.classroom && (
                                                        <span className="text-xs text-slate-400 dark:text-neutro-500">🏫 {h.classroom}</span>
                                                    )}
                                                    {grupo.groupCode && (
                                                        <span className="text-xs font-mono bg-slate-100 text-slate-500 dark:text-neutro-400 rounded px-1.5 py-0.5">
                                                            {grupo.groupCode}
                                                        </span>
                                                    )}
                                                </div>

                                                {isToday && sess && !isDone && (
                                                    <button
                                                        onClick={() => navigate(`/clase-en-vivo/${sess._id}`)}
                                                        className={`mt-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 ${
                                                            isLive
                                                                ? "bg-success text-white hover:bg-success shadow-sm"
                                                                : rel?.urgent
                                                                ? "bg-amber-100 text-amber-700 hover:bg-amber-200 animate-pulse"
                                                                : "bg-success text-success hover:bg-success"
                                                        }`}
                                                    >
                                                        {isLive ? "▶ Continuar clase" : "▶ Iniciar clase"}
                                                    </button>
                                                )}
                                            </li>
                                        );
                                    })}
                                </ul>
                            </motion.div>
                        );
                    })}
                </div>
            )}
        </motion.section>
    );
};

export default MiHorarioMaestro;

