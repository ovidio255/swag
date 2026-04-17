import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "../hooks/useAuth";
import schedulesService from "../services/schedulesService";
import * as groupsService from "../services/groupsService";
import * as subjectsService from "../services/subjectsService";
import * as teachersService from "../services/teachersService";
import * as classroomsService from "../services/classroomsService";

const DAYS = ["Domingo", "Lunes", "Martes", "Miercoles", "Jueves", "Viernes", "Sabado"];

const DAY_COLORS = {
  0: { dot: "bg-slate-400",   badge: "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300" },
  1: { dot: "bg-blue-500",    badge: "bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300" },
  2: { dot: "bg-violet-500",  badge: "bg-violet-50 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300" },
  3: { dot: "bg-pink-500",    badge: "bg-pink-50 dark:bg-pink-900/30 text-pink-700 dark:text-pink-300" },
  4: { dot: "bg-amber-500",   badge: "bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300" },
  5: { dot: "bg-emerald-500", badge: "bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300" },
  6: { dot: "bg-orange-500",  badge: "bg-orange-50 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300" },
};

const EMPTY_FORM = {
  groupId: "", subjectId: "", teacherId: "",
  dayOfWeek: 1, startTime: "07:00", endTime: "07:45", classroom: "",
};

const InputField = ({ label, children }) => (
  <div className="flex flex-col gap-1.5">
    <label className="text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-neutro-400">{label}</label>
    {children}
  </div>
);

const selectCls = "w-full rounded-xl border border-slate-200 dark:border-oscuro-200/60 bg-slate-50 dark:bg-oscuro-300 px-3 py-2.5 text-sm text-slate-900 dark:text-neutro-100 outline-none transition focus:border-primario-500 focus:ring-2 focus:ring-primario-500/20";

const Horarios = () => {
  const { user } = useAuth();
  const isCoord = user?.role === "coordinator";

  const [schedules, setSchedules] = useState([]);
  const [groups, setGroups] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [classrooms, setClassrooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [filtroGrupo, setFiltroGrupo] = useState("");

  useEffect(() => {
    Promise.all([
      schedulesService.getSchedules().then((d) => setSchedules(Array.isArray(d) ? d : [])),
      groupsService.getGroups().then((d) => setGroups(Array.isArray(d) ? d : [])),
      subjectsService.getSubjects().then((d) => setSubjects(Array.isArray(d) ? d : [])),
      teachersService.getTeachers().then((d) => setTeachers(Array.isArray(d) ? d : (d?.data ?? d?.teachers ?? []))),
      classroomsService.getClassrooms().then((d) => setClassrooms(Array.isArray(d) ? d : [])),
    ]).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    setSaving(true);
    try {
      const created = await schedulesService.createSchedule({ ...formData, dayOfWeek: Number(formData.dayOfWeek) });
      setSchedules((prev) => [...prev, created]);
      setShowModal(false);
      setFormData(EMPTY_FORM);
    } catch (err) {
      setFormError(err?.response?.data?.message ?? "No se pudo crear el horario.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Eliminar este horario?")) return;
    try {
      await schedulesService.deleteSchedule(id);
      setSchedules((prev) => prev.filter((s) => s._id !== id));
    } catch {
      setError("No se pudo eliminar el horario.");
    }
  };

  const set = (key) => (e) => setFormData((f) => ({ ...f, [key]: e.target.value }));

  const selectedGroup = groups.find((g) => g._id === formData.groupId);
  const groupCareerId = selectedGroup?.careerId?._id ?? selectedGroup?.careerId;
  const filteredSubjects = groupCareerId ? subjects.filter((s) => (s.careerId?._id ?? s.careerId) === groupCareerId) : subjects;
  const filteredTeachers = groupCareerId ? teachers.filter((t) => (t.careerId?._id ?? t.careerId) === groupCareerId) : teachers;

  // Agrupar por dia
  const byDay = DAYS.reduce((acc, _, i) => { acc[i] = []; return acc; }, {});
  schedules
    .filter((s) => !filtroGrupo || (s.groupId?._id ?? s.groupId) === filtroGrupo)
    .forEach((s) => { const d = s.dayOfWeek ?? 0; (byDay[d] = byDay[d] ?? []).push(s); });

  const activeDays = Object.entries(byDay).filter(([, arr]) => arr.length > 0);

  return (
    <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="space-y-6">

      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-neutro-100">Horarios</h2>
          <p className="text-sm text-slate-500 dark:text-neutro-400 mt-0.5">
            {schedules.length} horario{schedules.length !== 1 ? "s" : ""} registrado{schedules.length !== 1 ? "s" : ""}
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <select value={filtroGrupo} onChange={(e) => setFiltroGrupo(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-oscuro-200/60 bg-white dark:bg-oscuro-200 px-3 py-2 text-sm text-slate-700 dark:text-neutro-200 outline-none focus:border-primario-500 focus:ring-2 focus:ring-primario-500/20">
            <option value="">Todos los grupos</option>
            {groups.map((g) => <option key={g._id} value={g._id}>{g.groupCode}</option>)}
          </select>
          {isCoord && (
            <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} onClick={() => { setFormData(EMPTY_FORM); setFormError(""); setShowModal(true); }}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primario-500 to-esmeralda-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-primario-500/25 hover:opacity-90 transition">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
              Nuevo horario
            </motion.button>
          )}
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="ml-auto text-red-400 hover:text-red-600">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
      )}

      {/* Contenido */}
      {loading ? (
        <div className="flex justify-center py-20">
          <div className="inline-block w-6 h-6 border-2 border-primario-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : schedules.length === 0 ? (
        <div className="flex flex-col items-center py-20 text-center gap-3">
          <span className="text-5xl">📅</span>
          <p className="font-semibold text-slate-700 dark:text-neutro-200">Sin horarios registrados</p>
          {isCoord && <p className="text-sm text-slate-500 dark:text-neutro-400">Crea el primer horario con el boton de arriba</p>}
        </div>
      ) : activeDays.length === 0 ? (
        <div className="flex flex-col items-center py-16 text-center gap-2">
          <span className="text-4xl">🔍</span>
          <p className="font-semibold text-slate-700 dark:text-neutro-200">Sin horarios para este grupo</p>
        </div>
      ) : (
        <div className="space-y-6">
          {activeDays.map(([dayIdx, daySchedules]) => {
            const colors = DAY_COLORS[Number(dayIdx)];
            return (
              <div key={dayIdx}>
                <div className="flex items-center gap-2 mb-3">
                  <span className={`w-2.5 h-2.5 rounded-full ${colors.dot}`} />
                  <h3 className="text-sm font-bold uppercase tracking-widest text-slate-600 dark:text-neutro-300">{DAYS[Number(dayIdx)]}</h3>
                  <span className="text-xs text-slate-400 dark:text-neutro-500">{daySchedules.length} clase{daySchedules.length !== 1 ? "s" : ""}</span>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {daySchedules.map((s) => (
                    <div key={s._id} className="tarjeta-suave flex flex-col gap-3 p-5 hover:shadow-lg transition">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-bold text-slate-900 dark:text-neutro-100 text-base">{s.groupId?.groupCode ?? "—"}</p>
                          <span className={`inline-flex mt-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${colors.badge}`}>
                            {DAYS[Number(s.dayOfWeek)]}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 text-xs font-mono font-semibold text-slate-500 dark:text-neutro-400 bg-slate-100 dark:bg-oscuro-300 rounded-lg px-2.5 py-1.5 flex-shrink-0">
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6l4 2M12 2a10 10 0 100 20A10 10 0 0012 2z" /></svg>
                          {s.startTime} – {s.endTime}
                        </div>
                      </div>

                      <div className="space-y-1.5 text-sm">
                        {s.subjectId?.name && (
                          <div className="flex items-center gap-2 text-slate-700 dark:text-neutro-200">
                            <svg className="w-3.5 h-3.5 flex-shrink-0 text-slate-400 dark:text-neutro-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
                            <span className="truncate font-medium">{s.subjectId.name}</span>
                          </div>
                        )}
                        {s.teacherId && (
                          <div className="flex items-center gap-2 text-slate-600 dark:text-neutro-300">
                            <svg className="w-3.5 h-3.5 flex-shrink-0 text-slate-400 dark:text-neutro-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                            <span className="truncate">{s.teacherId.firstName} {s.teacherId.lastName}</span>
                          </div>
                        )}
                        {s.classroom && (
                          <div className="flex items-center gap-2 text-slate-600 dark:text-neutro-300">
                            <svg className="w-3.5 h-3.5 flex-shrink-0 text-slate-400 dark:text-neutro-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
                            <span>Aula {s.classroom}</span>
                          </div>
                        )}
                      </div>

                      {isCoord && (
                        <div className="pt-2 border-t border-slate-200 dark:border-white/5">
                          <button onClick={() => handleDelete(s._id)}
                            className="w-full rounded-lg py-1.5 text-xs font-semibold text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition">
                            Eliminar
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal nuevo horario */}
      <AnimatePresence>
        {showModal && (
          <motion.div className="fixed inset-0 z-50 flex items-center justify-center p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setShowModal(false)} />
            <motion.div className="relative w-full max-w-lg rounded-2xl bg-white dark:bg-oscuro-100 shadow-2xl border border-slate-200 dark:border-white/10 max-h-[90vh] overflow-y-auto"
              initial={{ scale: 0.9, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.9, opacity: 0, y: 20 }} transition={{ type: "spring", stiffness: 280, damping: 24 }}>
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/5 px-6 py-4">
                <h3 className="text-base font-bold text-slate-900 dark:text-neutro-100">Nuevo horario</h3>
                <button onClick={() => setShowModal(false)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-oscuro-200 transition">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <InputField label="Grupo">
                  <select value={formData.groupId} onChange={(e) => { set("groupId")(e); setFormData((f) => ({ ...f, groupId: e.target.value, subjectId: "", teacherId: "" })); }} required className={selectCls}>
                    <option value="">Selecciona un grupo…</option>
                    {groups.map((g) => <option key={g._id} value={g._id}>{g.groupCode}{g.careerId?.name ? ` — ${g.careerId.name}` : ""}</option>)}
                  </select>
                </InputField>

                <InputField label="Materia">
                  <select value={formData.subjectId} onChange={set("subjectId")} required className={selectCls}>
                    <option value="">Selecciona una materia…</option>
                    {filteredSubjects.map((s) => <option key={s._id} value={s._id}>{s.name}{s.code ? ` (${s.code})` : ""}</option>)}
                  </select>
                </InputField>

                <InputField label="Maestro">
                  <select value={formData.teacherId} onChange={set("teacherId")} required className={selectCls}>
                    <option value="">Selecciona un maestro…</option>
                    {filteredTeachers.map((t) => <option key={t._id} value={t._id}>{t.firstName} {t.lastName}</option>)}
                  </select>
                </InputField>

                <InputField label="Dia de la semana">
                  <select value={formData.dayOfWeek} onChange={set("dayOfWeek")} className={selectCls}>
                    {DAYS.map((d, i) => <option key={i} value={i}>{d}</option>)}
                  </select>
                </InputField>

                <div className="grid grid-cols-2 gap-3">
                  <InputField label="Hora inicio">
                    <input type="time" value={formData.startTime} onChange={set("startTime")} required className={selectCls} />
                  </InputField>
                  <InputField label="Hora fin">
                    <input type="time" value={formData.endTime} onChange={set("endTime")} required className={selectCls} />
                  </InputField>
                </div>

                <InputField label="Aula">
                  <select value={formData.classroom} onChange={set("classroom")} required className={selectCls}>
                    <option value="">Selecciona un aula…</option>
                    {classrooms.map((c) => <option key={c._id} value={c.code}>{c.code} – {c.name}</option>)}
                  </select>
                </InputField>

                {formError && <p className="rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 px-3 py-2 text-sm text-red-600 dark:text-red-400">{formError}</p>}

                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setShowModal(false)} className="flex-1 rounded-xl border border-slate-200 dark:border-oscuro-200/60 py-2.5 text-sm font-semibold text-slate-600 dark:text-neutro-300 hover:bg-slate-100 dark:hover:bg-oscuro-200 transition">
                    Cancelar
                  </button>
                  <button type="submit" disabled={saving} className="flex-1 rounded-xl bg-gradient-to-r from-primario-500 to-esmeralda-600 py-2.5 text-sm font-bold text-white hover:opacity-90 disabled:opacity-60 transition">
                    {saving ? "Guardando…" : "Guardar horario"}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
};

export default Horarios;
