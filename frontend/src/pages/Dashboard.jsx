import React, { useEffect, useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../hooks/useAuth";
import api from "../services/api";
import sessionsService from "../services/sessionsService";
import * as studentsService from "../services/studentsService";
import {
  Users, UserCog, BookOpen, LayoutGrid, CalendarDays, ClipboardList,
  ClipboardCheck, FileText, TrendingUp, CheckCircle2, Clock, AlertCircle,
  ChevronRight, GraduationCap, QrCode, BookMarked, Calendar,
} from "lucide-react";

// ── Helpers ────────────────────────────────────────────────────────────────
const Card = ({ children, className = "" }) => (
  <motion.div
    initial={{ opacity: 0, y: 14 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.35, ease: "easeOut" }}
    className={`bg-white dark:bg-oscuro-200 border border-slate-200 dark:border-white/5 rounded-2xl shadow-sm ${className}`}
  >
    {children}
  </motion.div>
);

const IconBox = ({ icon: Icon, color }) => (
  <div className={`w-10 h-10 flex items-center justify-center rounded-xl ${color} text-white shadow-sm flex-shrink-0`}>
    <Icon size={18} strokeWidth={2} />
  </div>
);

const StatBadge = ({ label, value, icon: Icon, color }) => (
  <motion.article
    initial={{ opacity: 0, y: 18 }}
    animate={{ opacity: 1, y: 0 }}
    whileHover={{ y: -3, scale: 1.02 }}
    transition={{ duration: 0.3 }}
    className="bg-white dark:bg-oscuro-200 border border-slate-200 dark:border-white/5 rounded-2xl shadow-sm p-5 overflow-hidden"
  >
    <div className="flex items-start justify-between">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-neutro-500">{label}</p>
        <p className="mt-1.5 text-3xl font-bold text-slate-800 dark:text-neutro-100">{value}</p>
      </div>
      <div className={`rounded-2xl ${color} p-3 shadow-sm`}>
        <Icon size={20} strokeWidth={2} className="text-white" />
      </div>
    </div>
  </motion.article>
);

const DIAS = ["Domingo", "Lunes", "Martes", "Miercoles", "Jueves", "Viernes", "Sabado"];
const todayDow = new Date().getDay();

// ── COORDINATOR ─────────────────────────────────────────────────────────────
const fetchStats = () => api.get("/dashboard/stats").then((r) => r.data);

const STATUS_SESSION = {
  scheduled:     { label: "Programada",  dot: "bg-blue-500",    text: "text-blue-600 dark:text-blue-400",    bg: "bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800/40" },
  "in-progress": { label: "En curso",    dot: "bg-emerald-500", text: "text-emerald-600 dark:text-emerald-400", bg: "bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800/40" },
  completed:     { label: "Finalizada",  dot: "bg-slate-300",   text: "text-slate-400 dark:text-neutro-500", bg: "bg-slate-50 dark:bg-oscuro-300 border-slate-200 dark:border-white/5" },
};

const DashboardCoordinator = ({ user }) => {
  const navigate = useNavigate();
  const { data: stats, isLoading } = useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: fetchStats,
    staleTime: 30_000,
    refetchInterval: 60_000,
  });

  const att = stats?.attendance ?? {};
  const today = stats?.todaySessions ?? {};
  const sessionsHoy = Array.isArray(stats?.sessionsToday) ? stats.sessionsToday : [];
  const recientes = Array.isArray(stats?.recentSessions) ? stats.recentSessions : [];
  const attRate = att.rate ?? null;

  const entityStats = [
    { label: "Alumnos",        value: isLoading ? "..." : (stats?.students ?? "—"),  icon: Users,        color: "bg-blue-500" },
    { label: "Maestros",       value: isLoading ? "..." : (stats?.teachers ?? "—"),  icon: UserCog,      color: "bg-amber-500" },
    { label: "Grupos activos", value: isLoading ? "..." : (stats?.groups ?? "—"),    icon: LayoutGrid,   color: "bg-purple-500" },
    { label: "Materias",       value: isLoading ? "..." : (stats?.subjects ?? "—"),  icon: BookOpen,     color: "bg-rose-500" },
  ];

  const accesos = [
    { label: "Alumnos",       to: "/alumnos",       icon: Users,          color: "bg-blue-500" },
    { label: "Maestros",      to: "/maestros",      icon: UserCog,        color: "bg-amber-500" },
    { label: "Materias",      to: "/materias",      icon: BookOpen,       color: "bg-emerald-500" },
    { label: "Horarios",      to: "/horarios",      icon: CalendarDays,   color: "bg-purple-500" },
    { label: "Grupos",        to: "/grupos",        icon: LayoutGrid,     color: "bg-rose-500" },
    { label: "Sesiones",      to: "/sesiones",      icon: ClipboardList,  color: "bg-teal-500" },
    { label: "Asistencia",    to: "/asistencia",    icon: ClipboardCheck, color: "bg-indigo-500" },
    { label: "Inscripciones", to: "/inscripciones", icon: FileText,       color: "bg-orange-500" },
  ];

  return (
    <div className="space-y-7">

      {/* Banner bienvenida */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="p-2">
        <p className="text-sm text-slate-400 dark:text-neutro-500 font-medium uppercase tracking-widest">Panel de Coordinacion</p>
        <h2 className="text-3xl font-bold mt-1 text-slate-900 dark:text-neutro-100">
          Bienvenido{user?.firstName ? `, ${user.firstName}` : ""}
        </h2>
        <p className="mt-1 text-slate-500 dark:text-neutro-400 text-sm">
          {DIAS[todayDow]}, {new Date().toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric" })}
        </p>
        {!isLoading && today.inProgress > 0 && (
          <div className="mt-3 inline-flex items-center gap-2 bg-primario-500/10 dark:bg-primario-500/20 rounded-xl px-4 py-2">
            <span className="w-2 h-2 rounded-full bg-primario-500 animate-pulse" />
            <span className="text-sm font-semibold text-primario-700 dark:text-primario-300">
              {today.inProgress} clase{today.inProgress > 1 ? "s" : ""} en curso ahora
            </span>
          </div>
        )}
      </motion.div>

      {/* Stats entidades */}
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-slate-400 dark:text-neutro-600 mb-3">Resumen institucional</p>
        <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
          {entityStats.map((s, i) => (
            <motion.div key={s.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}>
              <StatBadge label={s.label} value={s.value} icon={s.icon} color={s.color} />
            </motion.div>
          ))}
        </div>
      </div>

      {/* Faltas por grupo */}
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-slate-400 dark:text-neutro-600 mb-3">Faltas acumuladas por grupo</p>
        <Card className="!p-0 overflow-hidden">
          {isLoading ? (
            <div className="flex items-center gap-3 text-slate-400 dark:text-neutro-500 py-8 justify-center">
              <span className="inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
              <span className="text-sm">Cargando...</span>
            </div>
          ) : !stats?.absentsByGroup?.length ? (
            <div className="text-center py-8 p-6">
              <CheckCircle2 size={32} className="mx-auto text-emerald-400 mb-2" />
              <p className="text-sm text-slate-500 dark:text-neutro-400 font-medium">Sin faltas registradas aun</p>
            </div>
          ) : (() => {
            const maxAbs = stats.absentsByGroup[0]?.absences ?? 1;
            return (
              <div className="divide-y divide-slate-100 dark:divide-white/5">
                {stats.absentsByGroup.map((g, i) => {
                  const pct = Math.round((g.absences / maxAbs) * 100);
                  const level = g.absences >= 20 ? "red" : g.absences >= 10 ? "amber" : "emerald";
                  const barColor = level === "red" ? "bg-gradient-to-r from-red-500 to-rose-500"
                    : level === "amber" ? "bg-gradient-to-r from-amber-500 to-orange-400"
                    : "bg-gradient-to-r from-emerald-500 to-teal-400";
                  const badgeCls = level === "red"
                    ? "bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400"
                    : level === "amber"
                    ? "bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400"
                    : "bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400";
                  return (
                    <motion.div
                      key={g._id ?? i}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.05 }}
                      className="flex items-center gap-4 px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-oscuro-300/50 transition"
                    >
                      <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-oscuro-300 flex items-center justify-center text-xs font-black text-slate-400 dark:text-neutro-500 flex-shrink-0">{i + 1}</div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-sm font-bold text-slate-800 dark:text-neutro-100">{g.groupCode ?? "Grupo"}</span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${badgeCls}`}>{g.absences} falta{g.absences !== 1 ? "s" : ""}</span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 dark:bg-oscuro-300 overflow-hidden">
                          <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.7, ease: "easeOut", delay: 0.2 + i * 0.04 }} className={`h-full rounded-full ${barColor}`} />
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            );
          })()}
        </Card>
      </div>

      {/* Grid principal */}
      <div className="grid gap-5 lg:grid-cols-2">

        {/* Sesiones de hoy */}
        <Card className="!p-0 overflow-hidden">
          <div className="px-5 pt-5 pb-3 border-b border-slate-100 dark:border-white/5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <IconBox icon={CalendarDays} color="bg-blue-500" />
              <h3 className="text-sm font-bold text-slate-800 dark:text-neutro-100 uppercase tracking-wide">Sesiones de hoy</h3>
            </div>
            <Link to="/sesiones" className="text-xs font-semibold text-primario-500 dark:text-esmeralda-500 hover:underline flex items-center gap-1">
              Ver todas <ChevronRight size={12} />
            </Link>
          </div>
          <div className="p-3 space-y-2 max-h-80 overflow-y-auto scrollbar-hide">
            {isLoading ? (
              <div className="flex items-center gap-3 text-slate-400 py-6 justify-center">
                <span className="inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                <span className="text-sm">Cargando...</span>
              </div>
            ) : sessionsHoy.length === 0 ? (
              <div className="text-center py-8">
                <CalendarDays size={32} className="mx-auto text-slate-300 dark:text-neutro-600 mb-2" />
                <p className="text-sm text-slate-500 dark:text-neutro-400 font-medium">Sin sesiones programadas hoy</p>
              </div>
            ) : (
              sessionsHoy.map((s, i) => {
                const st = STATUS_SESSION[s.status] ?? STATUS_SESSION.scheduled;
                const teacher = s.teacherId;
                const nombreMaestro = teacher ? `${teacher.firstName ?? ""} ${teacher.lastName ?? ""}`.trim() : "Sin maestro";
                const materia = s.subjectId?.name ?? s.groupId?.groupCode ?? "—";
                const grupo = s.groupId?.groupCode ?? "—";
                return (
                  <motion.div key={s._id} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}
                    onClick={() => navigate("/sesiones")}
                    className={`flex items-center gap-3 rounded-xl p-3 cursor-pointer transition hover:shadow-md border ${st.bg}`}
                  >
                    <div className="flex-shrink-0 text-center w-14">
                      <p className="text-xs font-bold text-slate-800 dark:text-neutro-100">{s.startTime}</p>
                      <p className="text-[10px] text-slate-400 dark:text-neutro-500">{s.endTime}</p>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-800 dark:text-neutro-100 truncate">{materia}</p>
                      <p className="text-xs text-slate-500 dark:text-neutro-400 truncate">{grupo} · {nombreMaestro}</p>
                    </div>
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <div className={`w-2 h-2 rounded-full ${st.dot} ${s.status === "in-progress" ? "animate-pulse" : ""}`} />
                      <span className={`text-[10px] font-bold uppercase tracking-wide ${st.text}`}>{st.label}</span>
                    </div>
                  </motion.div>
                );
              })
            )}
          </div>
        </Card>

        {/* Asistencia global */}
        <div className="space-y-5">
          <Card className="!p-0 overflow-hidden">
            <div className="px-5 pt-5 pb-3 border-b border-slate-100 dark:border-white/5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <IconBox icon={TrendingUp} color="bg-purple-500" />
                <h3 className="text-sm font-bold text-slate-800 dark:text-neutro-100 uppercase tracking-wide">Asistencia global</h3>
              </div>
              <Link to="/asistencia" className="text-xs font-semibold text-primario-500 dark:text-esmeralda-500 hover:underline flex items-center gap-1">
                Detalle <ChevronRight size={12} />
              </Link>
            </div>
            <div className="p-5">
              {isLoading ? (
                <div className="flex items-center gap-3 text-slate-400 justify-center py-4">
                  <span className="inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  <span className="text-sm">Cargando...</span>
                </div>
              ) : att.total > 0 ? (
                <>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-slate-500 dark:text-neutro-400">Tasa de asistencia efectiva</span>
                    <span className={`text-2xl font-black ${attRate >= 80 ? "text-emerald-500" : attRate >= 60 ? "text-amber-500" : "text-red-500"}`}>{attRate}%</span>
                  </div>
                  <div className="h-3 rounded-full bg-slate-100 dark:bg-oscuro-300 overflow-hidden mb-4">
                    <motion.div initial={{ width: 0 }} animate={{ width: `${attRate}%` }} transition={{ duration: 0.9, ease: "easeOut", delay: 0.3 }}
                      className={`h-full rounded-full ${attRate >= 80 ? "bg-gradient-to-r from-emerald-500 to-teal-500" : attRate >= 60 ? "bg-gradient-to-r from-amber-500 to-orange-500" : "bg-gradient-to-r from-red-500 to-rose-500"}`}
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { label: "Presentes", value: att.present, cls: "text-emerald-600 dark:text-emerald-400", bg: "bg-emerald-50 dark:bg-emerald-900/20" },
                      { label: "Retardos",  value: att.late,    cls: "text-amber-600 dark:text-amber-400",    bg: "bg-amber-50 dark:bg-amber-900/20" },
                      { label: "Ausentes",  value: att.absent,  cls: "text-red-600 dark:text-red-400",        bg: "bg-red-50 dark:bg-red-900/20" },
                    ].map((item) => (
                      <div key={item.label} className={`rounded-xl ${item.bg} p-3 text-center`}>
                        <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-neutro-500 block mb-1">{item.label}</span>
                        <p className={`text-xl font-black ${item.cls}`}>{item.value}</p>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-slate-400 dark:text-neutro-600 text-center mt-3">Total registros: <strong>{att.total}</strong></p>
                </>
              ) : (
                <div className="text-center py-5">
                  <ClipboardCheck size={32} className="mx-auto text-slate-300 dark:text-neutro-600 mb-2" />
                  <p className="text-sm text-slate-500 dark:text-neutro-400 font-medium">Sin registros de asistencia aun</p>
                </div>
              )}
            </div>
          </Card>

          {recientes.length > 0 && (
            <Card className="!p-0 overflow-hidden">
              <div className="px-5 pt-4 pb-3 border-b border-slate-100 dark:border-white/5 flex items-center gap-2">
                <IconBox icon={CheckCircle2} color="bg-emerald-500" />
                <h3 className="text-sm font-bold text-slate-800 dark:text-neutro-100 uppercase tracking-wide">Ultimas sesiones</h3>
              </div>
              <div className="p-3 space-y-1.5">
                {recientes.map((s, i) => {
                  const teacher = s.teacherId;
                  const nombre = teacher ? `${teacher.firstName ?? ""} ${teacher.lastName ?? ""}`.trim() : "—";
                  const fecha = new Date(s.date).toLocaleDateString("es-MX", { day: "numeric", month: "short" });
                  return (
                    <motion.div key={s._id} initial={{ opacity: 0, x: -4 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}
                      onClick={() => navigate("/sesiones")}
                      className="flex items-center gap-3 rounded-xl p-2.5 bg-slate-50 dark:bg-oscuro-300/50 hover:bg-slate-100 dark:hover:bg-oscuro-300 transition cursor-pointer"
                    >
                      <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center flex-shrink-0">
                        <CheckCircle2 size={14} className="text-emerald-600 dark:text-emerald-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-slate-800 dark:text-neutro-100 truncate">{s.subjectId?.name ?? s.groupId?.groupCode ?? "Sesion"}</p>
                        <p className="text-[10px] text-slate-400 dark:text-neutro-500 truncate">{nombre} · {fecha}</p>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </Card>
          )}
        </div>
      </div>

      {/* Acceso rapido */}
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-slate-400 dark:text-neutro-600 mb-3">Acceso rapido</p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {accesos.map((a, i) => (
            <motion.div key={a.to} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} whileHover={{ scale: 1.02, x: 3 }}>
              <Link to={a.to} className="flex items-center gap-3 rounded-2xl border border-slate-200 dark:border-white/5 bg-white dark:bg-oscuro-200 p-4 shadow-sm hover:shadow-md hover:bg-slate-50 dark:hover:bg-oscuro-300 transition">
                <IconBox icon={a.icon} color={a.color} />
                <span className="font-semibold text-sm text-slate-800 dark:text-neutro-100">{a.label}</span>
                <ChevronRight size={16} className="ml-auto text-slate-400 dark:text-neutro-600" />
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ── TEACHER ──────────────────────────────────────────────────────────────────
const DashboardTeacher = ({ user }) => {
  const navigate = useNavigate();
  const [todaySessions, setTodaySessions] = useState([]);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [currentInfo, setCurrentInfo] = useState(null);
  const [attendanceRecords, setAttendanceRecords] = useState([]);

  useEffect(() => {
    sessionsService.getTodaySessions()
      .then((data) => setTodaySessions(Array.isArray(data) ? data : []))
      .catch(() => setTodaySessions([]))
      .finally(() => setLoadingSessions(false));
    sessionsService.getCurrentSession()
      .then((data) => setCurrentInfo(data ?? null))
      .catch(() => setCurrentInfo(null));
    api.get("/attendance").then((r) => {
      const recs = Array.isArray(r.data) ? r.data : (r.data?.records ?? r.data?.data ?? []);
      setAttendanceRecords(recs);
    }).catch(() => setAttendanceRecords([]));
  }, []);

  const nowMins = new Date().getHours() * 60 + new Date().getMinutes();
  const parseTime = (t) => { const [h, m] = (t ?? "00:00").split(":").map(Number); return h * 60 + m; };
  const completedToday = useMemo(() => todaySessions.filter((s) => s.status === "completed").length, [todaySessions]);
  const pendingToday = useMemo(() => todaySessions.filter((s) => s.status !== "completed").length, [todaySessions]);
  const upcomingSessions = useMemo(() => (
    todaySessions.filter((s) => s.status !== "completed" && parseTime(s.endTime) > nowMins)
      .sort((a, b) => parseTime(a.startTime) - parseTime(b.startTime))
  ), [todaySessions, nowMins]);

  const attStats = useMemo(() => {
    const total = attendanceRecords.length;
    if (total === 0) return null;
    const present = attendanceRecords.filter((r) => r.status === "present").length;
    const late = attendanceRecords.filter((r) => r.status === "late").length;
    const absent = attendanceRecords.filter((r) => r.status === "absent").length;
    const rate = Math.round(((present + late) / total) * 100);
    return { total, present, late, absent, rate };
  }, [attendanceRecords]);

  return (
    <div className="space-y-6">
      {/* Bienvenida */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="p-2">
        <p className="text-sm text-slate-400 dark:text-neutro-500 font-medium uppercase tracking-widest">Panel del Maestro</p>
        <h2 className="text-3xl font-bold mt-1 text-slate-900 dark:text-neutro-100">
          Hola, {user?.firstName ?? "Maestro"}
        </h2>
        <p className="mt-1 text-slate-500 dark:text-neutro-400 text-sm">
          {DIAS[todayDow]}, {new Date().toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric" })}
        </p>
      </motion.div>

      {currentInfo?.currentSession && currentInfo.currentSession.status !== "completed" && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-emerald-200 dark:border-emerald-800/40 bg-emerald-50 dark:bg-emerald-900/20 p-5 flex items-center justify-between gap-4 flex-wrap"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500 flex items-center justify-center shadow">
              <ClipboardList size={18} className="text-white" />
            </div>
            <div>
              <p className="text-sm font-bold text-emerald-700 dark:text-emerald-400">Clase en curso</p>
              <p className="text-xs text-slate-500 dark:text-neutro-400">
                <strong>{currentInfo.currentSession.subjectId?.name ?? currentInfo.currentSession.groupId?.groupCode ?? "Clase"}</strong>
                {" · "}{currentInfo.currentSession.startTime} - {currentInfo.currentSession.endTime}
              </p>
            </div>
          </div>
          <motion.button whileTap={{ scale: 0.97 }} onClick={() => navigate(`/clase-en-vivo/${currentInfo.currentSession._id}`)}
            className="rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white px-4 py-2 text-sm font-bold transition shadow-sm">
            Abrir clase y QR
          </motion.button>
        </motion.div>
      )}

      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <StatBadge label="Clases hoy"      value={loadingSessions ? "..." : todaySessions.length} icon={BookMarked}    color="bg-blue-500" />
        <StatBadge label="Completadas"     value={loadingSessions ? "..." : completedToday}        icon={CheckCircle2}  color="bg-emerald-500" />
        <StatBadge label="Pendientes"      value={loadingSessions ? "..." : pendingToday}           icon={Clock}         color="bg-amber-500" />
        <StatBadge label="Asistencia gral" value={attStats ? `${attStats.rate}%` : "—"}             icon={TrendingUp}    color="bg-purple-500" />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="!p-0 overflow-hidden">
          <div className="px-5 pt-5 pb-3 border-b border-slate-100 dark:border-white/5 flex items-center gap-2">
            <IconBox icon={CalendarDays} color="bg-blue-500" />
            <h3 className="text-sm font-bold text-slate-800 dark:text-neutro-100 uppercase tracking-wide">Proximas clases</h3>
          </div>
          <div className="p-4 space-y-2 max-h-72 overflow-y-auto scrollbar-hide">
            {loadingSessions ? (
              <div className="flex items-center gap-3 text-slate-400 py-4 justify-center">
                <span className="inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                <span className="text-sm">Cargando...</span>
              </div>
            ) : upcomingSessions.length > 0 ? (
              upcomingSessions.map((sess, i) => {
                const materia = sess.subjectId ?? sess.groupId?.subjectId ?? {};
                const sessActive = parseTime(sess.startTime) <= nowMins;
                return (
                  <motion.div key={sess._id} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                    onClick={() => navigate(`/clase-en-vivo/${sess._id}`)}
                    className={`flex items-center gap-3 rounded-xl p-3 cursor-pointer transition hover:shadow-md border ${
                      sessActive ? "bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800/40" : "bg-slate-50 dark:bg-oscuro-300/40 border-slate-200 dark:border-white/5"
                    }`}
                  >
                    <div className={`w-11 h-11 rounded-xl flex flex-col items-center justify-center flex-shrink-0 text-xs font-bold ${
                      sessActive ? "bg-emerald-500 text-white" : "bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400"
                    }`}>
                      {sess.startTime?.slice(0, 5)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-800 dark:text-neutro-100 truncate">{materia.name ?? sess.groupId?.groupCode ?? "Clase"}</p>
                      <p className="text-xs text-slate-400 dark:text-neutro-500">{sess.startTime} - {sess.endTime} · {sess.classroom}</p>
                    </div>
                    <span className={`text-[10px] font-bold px-2 py-1 rounded-full flex-shrink-0 uppercase tracking-wide ${
                      sessActive ? "bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400" : "bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400"
                    }`}>
                      {sessActive ? "En curso" : `En ${Math.max(0, parseTime(sess.startTime) - nowMins)}m`}
                    </span>
                  </motion.div>
                );
              })
            ) : (
              <div className="text-center py-6">
                <CalendarDays size={32} className="mx-auto text-slate-300 dark:text-neutro-600 mb-2" />
                <p className="text-sm text-slate-500 dark:text-neutro-400 font-medium">
                  {todaySessions.length > 0 ? "Todas las clases han finalizado" : "Sin clases programadas hoy"}
                </p>
              </div>
            )}
          </div>
        </Card>

        <Card className="!p-0 overflow-hidden">
          <div className="px-5 pt-5 pb-3 border-b border-slate-100 dark:border-white/5 flex items-center gap-2">
            <IconBox icon={TrendingUp} color="bg-purple-500" />
            <h3 className="text-sm font-bold text-slate-800 dark:text-neutro-100 uppercase tracking-wide">Reporte de asistencia</h3>
          </div>
          <div className="p-5 space-y-4">
            {attStats ? (
              <>
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-semibold text-slate-500 dark:text-neutro-400">Tasa efectiva</span>
                    <span className={`text-lg font-black ${attStats.rate >= 80 ? "text-emerald-500" : attStats.rate >= 60 ? "text-amber-500" : "text-red-500"}`}>{attStats.rate}%</span>
                  </div>
                  <div className="h-3 rounded-full bg-slate-100 dark:bg-oscuro-300 overflow-hidden">
                    <motion.div initial={{ width: 0 }} animate={{ width: `${attStats.rate}%` }} transition={{ duration: 0.8, ease: "easeOut", delay: 0.3 }}
                      className={`h-full rounded-full ${attStats.rate >= 80 ? "bg-gradient-to-r from-emerald-500 to-teal-500" : attStats.rate >= 60 ? "bg-gradient-to-r from-amber-500 to-orange-500" : "bg-gradient-to-r from-red-500 to-rose-500"}`}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: "Presentes", value: attStats.present, cls: "text-emerald-600 dark:text-emerald-400", bg: "bg-emerald-50 dark:bg-emerald-900/20" },
                    { label: "Retardos",  value: attStats.late,    cls: "text-amber-600 dark:text-amber-400",    bg: "bg-amber-50 dark:bg-amber-900/20" },
                    { label: "Ausentes",  value: attStats.absent,  cls: "text-red-600 dark:text-red-400",        bg: "bg-red-50 dark:bg-red-900/20" },
                  ].map((item) => (
                    <div key={item.label} className={`rounded-xl ${item.bg} p-3 text-center`}>
                      <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-neutro-500 block mb-1">{item.label}</span>
                      <p className={`text-xl font-black ${item.cls}`}>{item.value}</p>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-slate-400 dark:text-neutro-600 text-center">Total: <strong>{attStats.total}</strong></p>
              </>
            ) : (
              <div className="text-center py-6">
                <ClipboardCheck size={32} className="mx-auto text-slate-300 dark:text-neutro-600 mb-2" />
                <p className="text-sm text-slate-500 dark:text-neutro-400 font-medium">Sin registros aun</p>
              </div>
            )}
          </div>
        </Card>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { to: "/mi-horario-maestro", icon: CalendarDays,   label: "Mi Horario",           color: "bg-blue-500" },
          { to: "/sesiones",           icon: ClipboardList,  label: "Mis Sesiones",          color: "bg-purple-500" },
          { to: "/asistencia",         icon: ClipboardCheck, label: "Historial Asistencia",  color: "bg-amber-500" },
        ].map((a, i) => (
          <motion.div key={a.to} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} whileHover={{ scale: 1.02, x: 3 }}>
            <Link to={a.to} className="flex items-center gap-3 rounded-2xl border border-slate-200 dark:border-white/5 bg-white dark:bg-oscuro-200 p-4 shadow-sm hover:shadow-md hover:bg-slate-50 dark:hover:bg-oscuro-300 transition">
              <IconBox icon={a.icon} color={a.color} />
              <span className="font-semibold text-sm text-slate-800 dark:text-neutro-100">{a.label}</span>
              <ChevronRight size={16} className="ml-auto text-slate-400 dark:text-neutro-600" />
            </Link>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

// ── STUDENT ──────────────────────────────────────────────────────────────────
const DashboardStudent = ({ user }) => {
  const [schedules, setSchedules] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentInfo, setCurrentInfo] = useState(null);

  useEffect(() => {
    const param = user.studentNumber ?? user.profileId ?? user.id;
    if (!param) { setLoading(false); return; }
    Promise.all([
      studentsService.getStudentSchedule(param).catch(() => []),
      studentsService.getStudentAttendance(param).catch(() => []),
      sessionsService.getCurrentSession().catch(() => null),
    ]).then(([scheds, att, current]) => {
      setSchedules(Array.isArray(scheds) ? scheds : (scheds?.schedules ?? scheds?.data ?? []));
      setAttendance(Array.isArray(att) ? att : (att?.records ?? att?.data ?? []));
      setCurrentInfo(current ?? null);
    }).finally(() => setLoading(false));
  }, [user]);

  const todayClasses = useMemo(
    () => schedules.filter((s) => s.dayOfWeek === todayDow).sort((a, b) => (a.startTime ?? "").localeCompare(b.startTime ?? "")),
    [schedules]
  );
  const total = attendance.length;
  const presentes = attendance.filter((r) => r.status === "present").length;
  const retardos = attendance.filter((r) => r.status === "late").length;
  const pct = total > 0 ? Math.round(((presentes + retardos) / total) * 100) : null;

  return (
    <div className="space-y-7">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="p-2">
        <p className="text-sm text-slate-400 dark:text-neutro-500 font-medium uppercase tracking-widest">Alumno</p>
        <h2 className="text-3xl font-bold mt-1 text-slate-900 dark:text-neutro-100">
          Hola, {user?.firstName ?? "Alumno"}
        </h2>
        <p className="mt-1 text-slate-500 dark:text-neutro-400 text-sm">
          {DIAS[todayDow]}, {new Date().toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric" })}
        </p>
      </motion.div>

      {currentInfo?.currentSession && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-blue-200 dark:border-blue-800/40 bg-blue-50 dark:bg-blue-900/20 p-4"
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-blue-600 dark:text-blue-400 flex items-center gap-1.5">
            <AlertCircle size={12} /> Clase activa ahora
          </p>
          <p className="text-sm mt-1 text-slate-800 dark:text-neutro-100">
            Te toca <strong>{currentInfo.currentSession.subjectId?.name ?? "clase"}</strong> ({currentInfo.currentSession.startTime} - {currentInfo.currentSession.endTime})
          </p>
          <Link to="/escanear-qr" className="mt-3 inline-flex items-center gap-2 rounded-xl bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 text-sm font-bold transition shadow-sm">
            <QrCode size={16} /> Escanear QR
          </Link>
        </motion.div>
      )}

      {loading ? (
        <Card>
          <div className="flex flex-row gap-3 p-6 items-center text-slate-400 dark:text-neutro-500">
            <span className="inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
            <span className="text-sm">Cargando tu informacion...</span>
          </div>
        </Card>
      ) : (
        <>
          {pct !== null && (
            <Card>
              <div className="flex flex-col gap-4 p-6">
                <div className="flex items-center justify-between text-sm mb-2">
                  <span className="font-semibold text-slate-800 dark:text-neutro-100">Mi asistencia efectiva</span>
                  <span className={`font-black text-lg ${pct >= 80 ? "text-emerald-500" : pct >= 60 ? "text-amber-500" : "text-red-500"}`}>{pct}%</span>
                </div>
                <div className="h-3 rounded-full bg-slate-100 dark:bg-oscuro-300 overflow-hidden">
                  <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.8, ease: "easeOut" }}
                    className={`h-full rounded-full ${pct >= 80 ? "bg-gradient-to-r from-emerald-500 to-teal-500" : pct >= 60 ? "bg-gradient-to-r from-amber-500 to-orange-500" : "bg-gradient-to-r from-red-500 to-rose-500"}`}
                  />
                </div>
                <p className="text-xs text-slate-400 dark:text-neutro-600 mt-1.5">
                  {pct >= 80 ? "Excelente asistencia" : pct >= 60 ? "Asistencia regular, sigue mejorando" : "Riesgo de reprobacion por faltas"}
                </p>
              </div>
            </Card>
          )}

          <div>
            <h3 className="text-base font-semibold text-slate-800 dark:text-neutro-100 mb-3">
              Clases de hoy{todayClasses.length > 0 ? ` (${todayClasses.length})` : ""}
            </h3>
            {todayClasses.length === 0 ? (
              <Card>
                <div className="flex flex-row gap-3 p-6 items-center">
                  <CalendarDays size={24} className="text-slate-300 dark:text-neutro-600" />
                  <p className="text-sm text-slate-500 dark:text-neutro-400">No tienes clases hoy</p>
                </div>
              </Card>
            ) : (
              <div className="space-y-3">
                {todayClasses.map((h, i) => {
                  const grupo = h.groupId ?? {};
                  const materia = h.subjectId ?? grupo.subjectId ?? {};
                  return (
                    <motion.div key={h._id ?? i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06 }}
                      className="flex items-center gap-4 rounded-xl border border-slate-200 dark:border-white/5 bg-white dark:bg-oscuro-200 p-4"
                    >
                      <div className="w-12 h-12 flex flex-col items-center justify-center rounded-xl bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex-shrink-0 text-xs font-bold">
                        {h.startTime?.slice(0, 5)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-slate-800 dark:text-neutro-100 truncate">{materia.name ?? grupo.groupCode ?? "Clase"}</p>
                        <p className="text-xs text-slate-400 dark:text-neutro-500">{h.startTime} - {h.endTime} · {h.classroom ?? grupo.groupCode}</p>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {[
              { to: "/mi-horario",    icon: Calendar,      label: "Mi Horario",     color: "bg-blue-500" },
              { to: "/mi-asistencia", icon: ClipboardCheck, label: "Mi Asistencia", color: "bg-purple-500" },
              { to: "/mis-grupos",    icon: GraduationCap, label: "Mis Grupos",     color: "bg-emerald-500" },
              { to: "/escanear-qr",   icon: QrCode,        label: "Escanear QR",    color: "bg-rose-500" },
            ].map((a, i) => (
              <motion.div key={a.to} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} whileHover={{ scale: 1.02 }}>
                <Link to={a.to} className="flex items-center gap-3 rounded-2xl border border-slate-200 dark:border-white/5 bg-white dark:bg-oscuro-200 p-4 shadow-sm hover:shadow-md hover:bg-slate-50 dark:hover:bg-oscuro-300 transition">
                  <IconBox icon={a.icon} color={a.color} />
                  <span className="font-semibold text-sm text-slate-800 dark:text-neutro-100">{a.label}</span>
                  <ChevronRight size={16} className="ml-auto text-slate-400 dark:text-neutro-600" />
                </Link>
              </motion.div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

// ── Root ─────────────────────────────────────────────────────────────────────
const Dashboard = () => {
  const { user } = useAuth();
  if (!user) return null;
  if (user.role === "coordinator") return <DashboardCoordinator user={user} />;
  if (user.role === "teacher") return <DashboardTeacher user={user} />;
  return <DashboardStudent user={user} />;
};

export default Dashboard;
