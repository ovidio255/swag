import React, { useEffect, useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "../hooks/useAuth";
import sessionsService from "../services/sessionsService";
import schedulesService from "../services/schedulesService";
import groupsService from "../services/groupsService";
import attendanceService from "../services/attendanceService";

const STATUS_MAP = {
  scheduled:     { label: "Programada",  dot: "bg-blue-500",    bg: "bg-blue-50",    text: "text-blue-700",    border: "border-blue-200" },
  "in-progress": { label: "En curso",    dot: "bg-amber-500",   bg: "bg-amber-50",  text: "text-amber-700",  border: "border-amber-200" },
  completed:     { label: "Completada",  dot: "bg-emerald-500", bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200" },
  cancelled:     { label: "Cancelada",   dot: "bg-red-500",     bg: "bg-red-50",      text: "text-red-700",      border: "border-red-200" },
};

const FILTRO_ESTADOS = [
  { value: "all", label: "Todas" },
  { value: "scheduled", label: "Programadas" },
  { value: "in-progress", label: "En curso" },
  { value: "completed", label: "Completadas" },
  { value: "cancelled", label: "Canceladas" },
];

const Sesiones = () => {
  const { user } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [selectedSession, setSelectedSession] = useState(null);
  const [showAttendance, setShowAttendance] = useState(false);
  const [attendanceRecords, setAttendanceRecords] = useState([]);

  // Filtros
  const [filtroEstado, setFiltroEstado] = useState("all");
  const [filtroTexto, setFiltroTexto] = useState("");
  const [filtroFecha, setFiltroFecha] = useState("");
  const [ordenar, setOrdenar] = useState("recientes");

  const [formData, setFormData] = useState({
    scheduleId: "",
    groupId: "",
    teacherId: "",
    subjectId: "",
    date: new Date().toISOString().split("T")[0],
    startTime: "",
    endTime: "",
    classroom: "",
    notes: "",
  });

  useEffect(() => {
    loadSessions();
    if (user?.role === "coordinator") {
      loadSchedules();
      loadGroups();
    }
  }, [user]);

  const loadSessions = async () => {
    try {
      setLoading(true);
      let data;
      if (user?.role === "teacher") {
        data = await sessionsService.getSessionsByTeacher();
      } else {
        data = await sessionsService.getSessions();
      }
      setSessions(Array.isArray(data) ? data : []);
    } catch (err) {
      setError("Error cargando sesiones: " + err.message);
      setSessions([]);
    } finally {
      setLoading(false);
    }
  };

  const loadSchedules = async () => {
    try {
      const data = await schedulesService.getSchedules();
      setSchedules(Array.isArray(data) ? data : []);
    } catch (err) {
      setSchedules([]);
    }
  };

  const loadGroups = async () => {
    try {
      const data = await groupsService.getGroups();
      setGroups(Array.isArray(data) ? data : []);
    } catch (err) {
      setGroups([]);
    }
  };

  // Sesiones filtradas
  const sesionesFiltradas = useMemo(() => {
    let result = [...sessions];

    if (filtroEstado !== "all") {
      result = result.filter((s) => s.status === filtroEstado);
    }
    if (filtroTexto.trim()) {
      const q = filtroTexto.toLowerCase();
      result = result.filter((s) =>
        (s.groupId?.groupCode ?? "").toLowerCase().includes(q) ||
        (s.subjectId?.name ?? "").toLowerCase().includes(q) ||
        (s.classroom ?? "").toLowerCase().includes(q) ||
        (s.teacherId?.firstName ?? "").toLowerCase().includes(q) ||
        (s.teacherId?.lastName ?? "").toLowerCase().includes(q)
      );
    }
    if (filtroFecha) {
      result = result.filter((s) => s.date?.startsWith(filtroFecha));
    }

    result.sort((a, b) => {
      if (ordenar === "recientes") return new Date(b.date) - new Date(a.date);
      if (ordenar === "antiguas") return new Date(a.date) - new Date(b.date);
      return 0;
    });

    return result;
  }, [sessions, filtroEstado, filtroTexto, filtroFecha, ordenar]);

  // Stats
  const stats = useMemo(() => ({
    total: sessions.length,
    scheduled: sessions.filter((s) => s.status === "scheduled").length,
    inProgress: sessions.filter((s) => s.status === "in-progress").length,
    completed: sessions.filter((s) => s.status === "completed").length,
  }), [sessions]);

  const handleScheduleChange = (e) => {
    const scheduleId = e.target.value;
    const schedule = schedules.find((s) => s._id === scheduleId);
    if (schedule) {
      const groupIdVal = schedule.groupId._id || schedule.groupId;
      const teacherIdVal = schedule.teacherId?._id || schedule.teacherId;
      const subjectIdVal = schedule.subjectId?._id || schedule.subjectId;
      setFormData((prev) => ({
        ...prev,
        scheduleId,
        groupId: groupIdVal,
        teacherId: teacherIdVal,
        subjectId: subjectIdVal,
        startTime: schedule.startTime,
        endTime: schedule.endTime,
        classroom: schedule.classroom || prev.classroom,
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.scheduleId) { setError("Selecciona un horario"); return; }
    if (!formData.groupId) { setError("Selecciona un grupo"); return; }
    if (!formData.teacherId) { setError("No se encontró profesor asignado al grupo"); return; }
    if (!formData.date) { setError("Selecciona una fecha"); return; }

    try {
      setLoading(true);
      const newSession = await sessionsService.createSession(formData);
      setSessions([...sessions, newSession]);
      setShowForm(false);
      setFormData({ scheduleId: "", groupId: "", teacherId: "", subjectId: "", date: new Date().toISOString().split("T")[0], startTime: "", endTime: "", classroom: "", notes: "" });
      setError(null);
    } catch (err) {
      setError("Error creando sesión: " + (err.response?.data?.message || err.message));
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteSession = async (sessionId) => {
    if (window.confirm("¿Eliminar esta sesión?")) {
      try {
        await sessionsService.deleteSession(sessionId);
        setSessions(sessions.filter((s) => s._id !== sessionId));
      } catch (err) {
        setError("Error eliminando sesión: " + err.message);
      }
    }
  };

  const handleStatusChange = async (sessionId, newStatus) => {
    try {
      await sessionsService.updateSessionStatus(sessionId, newStatus);
      setSessions(sessions.map((s) => s._id === sessionId ? { ...s, status: newStatus } : s));
    } catch (err) {
      setError("Error actualizando estado: " + err.message);
    }
  };

  const handleMarkAttendance = async (session) => {
    try {
      setSelectedSession(session);
      const records = await attendanceService.getAttendanceBySession(session._id);
      setAttendanceRecords(records.map((r) => ({ ...r, recordId: r._id, status: r.status })));
      setShowAttendance(true);
    } catch (err) {
      setError("Error cargando asistencia: " + err.message);
    }
  };

  const handleAttendanceStatusChange = (index, status) => {
    const newRecords = [...attendanceRecords];
    newRecords[index].status = status;
    setAttendanceRecords(newRecords);
  };

  const handleSaveAttendance = async () => {
    try {
      setLoading(true);
      const records = attendanceRecords.map((r) => ({
        studentId: r.studentId._id,
        enrollmentId: r.enrollmentId,
        status: r.status,
        notes: r.notes,
      }));
      await attendanceService.markAttendanceBySession({ sessionId: selectedSession._id, records });
      setShowAttendance(false);
      setSelectedSession(null);
      setAttendanceRecords([]);
      setError(null);
    } catch (err) {
      setError("Error guardando asistencia: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const limpiarFiltros = () => {
    setFiltroEstado("all");
    setFiltroTexto("");
    setFiltroFecha("");
    setOrdenar("recientes");
  };

  const hayFiltros = filtroEstado !== "all" || filtroTexto || filtroFecha;

  if (loading && sessions.length === 0) {
    return (
      <div className="flex items-center justify-center py-20 gap-3 text-slate-400 dark:text-neutro-500">
        <div className="w-6 h-6 border-2 border-current border-t-transparent rounded-full animate-spin" />
        <span className="text-sm font-medium">Cargando sesiones…</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="titulo-seccion">Sesiones de Clase</h1>
          <p className="descripcion-suave">{user?.role === "teacher" ? "Historial y seguimiento de tus clases (se generan automáticamente desde tu horario)" : "Administra y da seguimiento a las sesiones"}</p>
        </div>
        {user?.role === "coordinator" && (
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => setShowForm(!showForm)}
            className={`boton-principal ${showForm ? "!from-slate-500 !to-slate-600 !shadow-slate-500/30" : ""}`}
          >
            {showForm ? "✕ Cancelar" : "+ Nueva Sesión"}
          </motion.button>
        )}
      </div>

      {/* Error */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="mensaje-estado mensaje-fallo flex items-center justify-between"
          >
            <span>{error}</span>
            <button onClick={() => setError(null)} className="ml-3 font-bold hover:opacity-70 transition">✕</button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Stats rápidos */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Total", value: stats.total, icon: "📋", color: "from-slate-500 to-slate-600" },
          { label: "Programadas", value: stats.scheduled, icon: "📅", color: "from-blue-500 to-blue-600" },
          { label: "En curso", value: stats.inProgress, icon: "🟢", color: "from-amber-500 to-amber-600" },
          { label: "Completadas", value: stats.completed, icon: "✅", color: "from-emerald-500 to-emerald-600" },
        ].map((s) => (
          <div key={s.label} className="tarjeta-suave p-4 flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${s.color} flex items-center justify-center text-lg shadow-md`}>{s.icon}</div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-neutro-400">{s.label}</p>
              <p className="text-xl font-black text-slate-900 dark:text-neutro-100">{s.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Formulario crear sesión */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="tarjeta-suave p-6">
              <h2 className="text-lg font-bold text-slate-900 mb-5 flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center text-white text-sm shadow">+</span>
                Crear Nueva Sesión
              </h2>
              <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="campo-formulario">
                  <label className="etiqueta-formulario">Horario</label>
                  <select value={formData.scheduleId} onChange={handleScheduleChange} required className="input-formulario">
                    <option value="">Seleccionar horario</option>
                    {schedules.map((schedule) => (
                      <option key={schedule._id} value={schedule._id}>
                        {schedule.groupId?.groupCode} – {schedule.subjectId?.name ?? "Materia"} – {schedule.startTime} a {schedule.endTime} ({schedule.classroom})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="campo-formulario">
                  <label className="etiqueta-formulario">Grupo asignado</label>
                  <div className="input-formulario !bg-slate-100 dark:!bg-oscuro-300 dark:!bg-slate-100/30 dark:bg-oscuro-300/30 cursor-default">
                    {schedules.find((s) => s._id === formData.scheduleId)?.groupId?.groupCode || "—"}
                  </div>
                </div>

                <div className="campo-formulario">
                  <label className="etiqueta-formulario">Fecha</label>
                  <input type="date" value={formData.date} onChange={(e) => setFormData({ ...formData, date: e.target.value })} required className="input-formulario" />
                </div>

                <div className="campo-formulario">
                  <label className="etiqueta-formulario">Aula</label>
                  <input type="text" value={formData.classroom} onChange={(e) => setFormData({ ...formData, classroom: e.target.value })} required className="input-formulario" placeholder="Ej. A101" />
                </div>

                <div className="campo-formulario">
                  <label className="etiqueta-formulario">Profesor asignado</label>
                  <div className={`input-formulario cursor-default ${formData.teacherId ? "!border-emerald-300 !bg-emerald-50 dark:!border-emerald-700/40 dark:!bg-emerald-950/20" : "!border-red-300 !bg-red-50 dark:!border-red-700/40 dark:!bg-red-950/20"}`}>
                    {formData.teacherId ? (
                      <span className="text-emerald-700 font-semibold">
                        {schedules.find((s) => s._id === formData.scheduleId)?.teacherId?.firstName} {schedules.find((s) => s._id === formData.scheduleId)?.teacherId?.lastName}
                      </span>
                    ) : (
                      <span className="text-red-600 font-semibold text-xs">⚠️ Selecciona un horario</span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="campo-formulario">
                    <label className="etiqueta-formulario">Hora inicio</label>
                    <input type="time" value={formData.startTime} onChange={(e) => setFormData({ ...formData, startTime: e.target.value })} required className="input-formulario" />
                  </div>
                  <div className="campo-formulario">
                    <label className="etiqueta-formulario">Hora fin</label>
                    <input type="time" value={formData.endTime} onChange={(e) => setFormData({ ...formData, endTime: e.target.value })} required className="input-formulario" />
                  </div>
                </div>

                <div className="campo-formulario sm:col-span-2">
                  <label className="etiqueta-formulario">Notas (opcional)</label>
                  <textarea value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} className="input-formulario" rows="2" placeholder="Notas sobre la sesión…" />
                </div>

                <div className="sm:col-span-2 flex gap-3 pt-2">
                  <button type="submit" disabled={loading || !formData.teacherId} className="boton-principal flex-1 disabled:opacity-50 disabled:cursor-not-allowed">
                    {loading ? "Creando…" : "Crear Sesión"}
                  </button>
                  <button type="button" onClick={() => setShowForm(false)} className="flex-1 rounded-xl border border-slate-200 dark:border-oscuro-200/60 py-3 text-sm font-bold text-slate-600 dark:text-neutro-300 hover:bg-slate-100 dark:hover:bg-oscuro-200 transition">
                    Cancelar
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Filtros */}
      <div className="tarjeta-suave p-4">
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
          {/* Búsqueda */}
          <div className="relative flex-1 w-full sm:max-w-xs">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-neutro-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
            <input
              type="text"
              placeholder="Buscar grupo, materia, aula…"
              value={filtroTexto}
              onChange={(e) => setFiltroTexto(e.target.value)}
              className="input-formulario !pl-9 !py-2.5 text-xs"
            />
          </div>

          {/* Estado */}
          <div className="flex gap-1.5 flex-wrap">
            {FILTRO_ESTADOS.map((f) => (
              <button
                key={f.value}
                onClick={() => setFiltroEstado(f.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  filtroEstado === f.value
                    ? "bg-primario-500 text-white shadow-md shadow-primario-500/25"
                    : "bg-slate-100 dark:bg-oscuro-300 text-slate-600 dark:text-neutro-300 hover:bg-slate-200 dark:hover:bg-oscuro-200"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Fecha */}
          <input
            type="date"
            value={filtroFecha}
            onChange={(e) => setFiltroFecha(e.target.value)}
            className="input-formulario !py-2 !text-xs !w-auto"
          />

          {/* Orden */}
          <select value={ordenar} onChange={(e) => setOrdenar(e.target.value)} className="input-formulario !py-2 !text-xs !w-auto">
            <option value="recientes">Más recientes</option>
            <option value="antiguas">Más antiguas</option>
          </select>

          {hayFiltros && (
            <button onClick={limpiarFiltros} className="text-xs font-bold text-red-500 hover:text-red-600 transition whitespace-nowrap">
              ✕ Limpiar
            </button>
          )}
        </div>

        <p className="text-xs text-slate-400 dark:text-neutro-500 mt-2">
          Mostrando {sesionesFiltradas.length} de {sessions.length} sesiones
        </p>
      </div>

      {/* Lista de sesiones — tabla */}
      {sesionesFiltradas.length > 0 ? (
        <div className="tarjeta-suave overflow-hidden">
          {/* Vista escritorio */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-oscuro-200/60/50">
                  <th className="px-5 py-3.5 text-left text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-neutro-400">Grupo</th>
                  <th className="px-5 py-3.5 text-left text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-neutro-400">Asignatura</th>
                  <th className="px-5 py-3.5 text-left text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-neutro-400">Fecha</th>
                  <th className="px-5 py-3.5 text-left text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-neutro-400">Hora</th>
                  <th className="px-5 py-3.5 text-left text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-neutro-400">Aula</th>
                  <th className="px-5 py-3.5 text-left text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-neutro-400">Estado</th>
                  <th className="px-5 py-3.5 text-right text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-neutro-400">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {sesionesFiltradas.map((session, i) => {
                  const st = STATUS_MAP[session.status] ?? STATUS_MAP.scheduled;
                  return (
                    <motion.tr
                      key={session._id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: i * 0.02 }}
                      className="border-b border-slate-100 dark:border-white/5 hover:bg-slate-50 dark:hover:bg-oscuro-300/60 transition"
                    >
                      <td className="px-5 py-3.5 font-bold text-slate-800 dark:text-neutro-100">{session.groupId?.groupCode ?? "—"}</td>
                      <td className="px-5 py-3.5 text-slate-600 dark:text-neutro-300">{session.subjectId?.name ?? "—"}</td>
                      <td className="px-5 py-3.5 text-slate-600 dark:text-neutro-300">{new Date(session.date).toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "numeric" })}</td>
                      <td className="px-5 py-3.5 text-slate-600 dark:text-neutro-300 font-mono text-xs">{session.startTime} – {session.endTime}</td>
                      <td className="px-5 py-3.5 text-slate-600 dark:text-neutro-300">{session.classroom}</td>
                      <td className="px-5 py-3.5">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide ${st.bg} ${st.text}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                          {st.label}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          {user?.role === "teacher" && session.status === "scheduled" && (
                            <button onClick={() => handleStatusChange(session._id, "in-progress")} className="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-[10px] font-bold transition shadow-sm" title="Iniciar sesión">
                              ▶ Iniciar
                            </button>
                          )}
                          {user?.role === "teacher" && session.status === "in-progress" && (
                            <>
                              <button onClick={() => handleMarkAttendance(session)} className="px-2.5 py-1.5 rounded-lg bg-blue-500 hover:bg-blue-600 text-white text-[10px] font-bold transition shadow-sm" title="Asistencia">
                                📋 Asistencia
                              </button>
                              <button onClick={() => handleStatusChange(session._id, "completed")} className="px-2.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-[10px] font-bold transition shadow-sm" title="Finalizar">
                                ✓ Terminar
                              </button>
                            </>
                          )}
                          {user?.role === "coordinator" && (
                            <button onClick={() => handleDeleteSession(session._id)} className="px-2.5 py-1.5 rounded-lg bg-red-500 hover:bg-red-600 text-white text-[10px] font-bold transition shadow-sm" title="Eliminar">
                              🗑
                            </button>
                          )}
                          {session.notes && (
                            <span className="ml-1 text-slate-400 dark:text-neutro-500" title={session.notes}>💬</span>
                          )}
                        </div>
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Vista móvil — cards */}
          <div className="md:hidden divide-y divide-slate-100">
            {sesionesFiltradas.map((session, i) => {
              const st = STATUS_MAP[session.status] ?? STATUS_MAP.scheduled;
              return (
                <motion.div
                  key={session._id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03 }}
                  className="p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-slate-800 dark:text-neutro-100">{session.groupId?.groupCode}</p>
                      <p className="text-xs text-slate-500 dark:text-neutro-400">{session.subjectId?.name}</p>
                    </div>
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${st.bg} ${st.text}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                      {st.label}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-neutro-400">
                    <span>📅 {new Date(session.date).toLocaleDateString("es-MX")}</span>
                    <span>🕐 {session.startTime} – {session.endTime}</span>
                    <span>📍 {session.classroom}</span>
                  </div>
                  {session.notes && <p className="text-xs text-slate-400 dark:text-neutro-500 italic">💬 {session.notes}</p>}
                  <div className="flex gap-2 pt-1">
                    {user?.role === "teacher" && session.status === "scheduled" && (
                      <button onClick={() => handleStatusChange(session._id, "in-progress")} className="flex-1 px-3 py-2 rounded-lg bg-amber-500 text-white text-xs font-bold">▶ Iniciar</button>
                    )}
                    {user?.role === "teacher" && session.status === "in-progress" && (
                      <>
                        <button onClick={() => handleMarkAttendance(session)} className="flex-1 px-3 py-2 rounded-lg bg-blue-500 text-white text-xs font-bold">📋 Asistencia</button>
                        <button onClick={() => handleStatusChange(session._id, "completed")} className="flex-1 px-3 py-2 rounded-lg bg-emerald-500 text-white text-xs font-bold">✓ Terminar</button>
                      </>
                    )}
                    {user?.role === "coordinator" && (
                      <button onClick={() => handleDeleteSession(session._id)} className="px-3 py-2 rounded-lg bg-red-500 text-white text-xs font-bold">🗑 Eliminar</button>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="tarjeta-suave py-16 text-center">
          <span className="text-4xl block mb-3">{hayFiltros ? "🔍" : "📋"}</span>
          <p className="text-base font-semibold text-slate-700 dark:text-neutro-200">
            {hayFiltros ? "Sin resultados" : "No hay sesiones disponibles"}
          </p>
          <p className="text-sm text-slate-400 dark:text-neutro-500 mt-1">
            {hayFiltros ? "Intenta con otros filtros" : "Las sesiones se generan automáticamente desde los horarios"}
          </p>
          {hayFiltros && (
            <button onClick={limpiarFiltros} className="mt-4 px-4 py-2 rounded-xl bg-slate-100 text-slate-600 dark:text-neutro-300 text-sm font-bold hover:bg-slate-200 transition">
              Limpiar filtros
            </button>
          )}
        </div>
      )}

      {/* Modal de asistencia */}
      <AnimatePresence>
        {showAttendance && selectedSession && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50"
            onClick={() => setShowAttendance(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-oscuro-100 rounded-2xl shadow-2xl border border-slate-200 dark:border-white/10 max-w-3xl w-full max-h-[85vh] overflow-hidden flex flex-col"
            >
              <div className="bg-gradient-to-r from-primario-600 to-esmeralda-600 text-white p-5 flex justify-between items-center flex-shrink-0">
                <div>
                  <h2 className="text-lg font-bold">Asistencia</h2>
                  <p className="text-sm text-white/70">{selectedSession.groupId?.groupCode} · {selectedSession.subjectId?.name}</p>
                </div>
                <button onClick={() => setShowAttendance(false)} className="w-9 h-9 rounded-xl bg-white/20 hover:bg-white/30 flex items-center justify-center transition text-lg font-bold">✕</button>
              </div>

              <div className="overflow-y-auto flex-1 p-5">
                {attendanceRecords.length > 0 ? (
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b-2 border-slate-200 dark:border-oscuro-200/60">
                        <th className="px-4 py-2.5 text-left text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-neutro-400">Estudiante</th>
                        <th className="px-4 py-2.5 text-left text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-neutro-400">Estado</th>
                        <th className="px-4 py-2.5 text-left text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-neutro-400">Notas</th>
                      </tr>
                    </thead>
                    <tbody>
                      {attendanceRecords.map((record, index) => (
                        <tr key={record._id} className="border-b border-slate-200 dark:border-oscuro-200/60/50">
                          <td className="px-4 py-3 font-medium text-slate-800 dark:text-neutro-100">
                            {record.studentId?.firstName} {record.studentId?.lastName}
                          </td>
                          <td className="px-4 py-3">
                            <select
                              value={record.status}
                              onChange={(e) => handleAttendanceStatusChange(index, e.target.value)}
                              className="input-formulario !py-1.5 !px-2 !text-xs"
                            >
                              <option value="present">Presente</option>
                              <option value="absent">Ausente</option>
                              <option value="late">Retardo</option>
                            </select>
                          </td>
                          <td className="px-4 py-3">
                            <input
                              type="text"
                              value={record.notes || ""}
                              onChange={(e) => {
                                const newRecords = [...attendanceRecords];
                                newRecords[index].notes = e.target.value;
                                setAttendanceRecords(newRecords);
                              }}
                              placeholder="Notas…"
                              className="input-formulario !py-1.5 !px-2 !text-xs"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="text-center py-10">
                    <span className="text-3xl block mb-2">📋</span>
                    <p className="text-sm text-slate-500 dark:text-neutro-400">No hay estudiantes en esta sesión</p>
                  </div>
                )}
              </div>

              {attendanceRecords.length > 0 && (
                <div className="p-5 border-t border-slate-200 dark:border-oscuro-200/60/50 flex gap-3 flex-shrink-0">
                  <button onClick={() => setShowAttendance(false)} className="boton-secundario flex-1">Cancelar</button>
                  <button onClick={handleSaveAttendance} disabled={loading} className="boton-principal flex-1 disabled:opacity-50">
                    {loading ? "Guardando…" : "Guardar Asistencia"}
                  </button>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Sesiones;

