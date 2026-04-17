import React, { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  getEnrollments,
  createEnrollment,
  updateEnrollmentStatus,
} from "../services/enrollmentsService";
import { getStudents } from "../services/studentsService";
import { getGroups } from "../services/groupsService";
import { getCareers } from "../services/careersService";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

const ContenedorAnimado = motion.section;

const ESTADO_BADGE = {
  active: "bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300",
  dropped: "bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400",
};

const ESTADO_LABEL = { active: "Activa", dropped: "Baja" };

const Inscripciones = () => {
  const clienteQuery = useQueryClient();
  const [filtros, setFiltros] = useState({ studentId: "", groupId: "", status: "" });
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ studentId: "", groupId: "" });
  const [formError, setFormError] = useState("");
  const [busqAlumno, setBusqAlumno] = useState("");
  const [busqGrupo, setBusqGrupo] = useState("");
  const [carreraForm, setCarreraForm] = useState("");

  // ── Queries ──────────────────────────────────────────────────
  const { data: inscripciones = [], isLoading, isError } = useQuery({
    queryKey: ["inscripciones", filtros],
    queryFn: () => getEnrollments(Object.fromEntries(Object.entries(filtros).filter(([, v]) => v))),
    staleTime: 1000 * 30,
  });

  const { data: alumnos = [] } = useQuery({
    queryKey: ["alumnos-select"],
    queryFn: () => getStudents({ limit: 200 }),
    staleTime: 1000 * 60,
  });

  const { data: grupos = [] } = useQuery({
    queryKey: ["grupos-select"],
    queryFn: () => getGroups({ limit: 200 }),
    staleTime: 1000 * 60,
  });

  const { data: carreras = [] } = useQuery({
    queryKey: ["carreras"],
    queryFn: getCareers,
    staleTime: 1000 * 60 * 5,
  });

  // ── Mutations ────────────────────────────────────────────────
  const accionCrear = useMutation({
    mutationFn: () => createEnrollment({ studentId: form.studentId, groupId: form.groupId }),
    onSuccess: () => {
      clienteQuery.invalidateQueries({ queryKey: ["inscripciones"] });
      setModal(false);
      setForm({ studentId: "", groupId: "" });
      setFormError("");
      setCarreraForm("");
    },
    onError: (err) => {
      setFormError(
        err?.response?.data?.message ||
        err?.message ||
        "No se pudo crear la inscripción."
      );
    },
  });

  const accionBaja = useMutation({
    mutationFn: (id) => updateEnrollmentStatus(id, "dropped"),
    onSuccess: () => clienteQuery.invalidateQueries({ queryKey: ["inscripciones"] }),
  });

  const accionReactivar = useMutation({
    mutationFn: (id) => updateEnrollmentStatus(id, "active"),
    onSuccess: () => clienteQuery.invalidateQueries({ queryKey: ["inscripciones"] }),
  });

  // ── Helpers ──────────────────────────────────────────────────
  const alumnosFiltrados = alumnos.filter((a) => {
    const t = busqAlumno.toLowerCase();
    const carreraMatch = !carreraForm || (a.careerId?._id ?? a.careerId) === carreraForm;
    return (
      carreraMatch &&
      (!t ||
        `${a.firstName} ${a.lastName}`.toLowerCase().includes(t) ||
        a.studentNumber?.toLowerCase().includes(t))
    );
  });

  const gruposFiltrados = grupos.filter((g) => {
    const t = busqGrupo.toLowerCase();
    const carreraMatch = !carreraForm || (g.careerId?._id ?? g.careerId) === carreraForm;
    return (
      carreraMatch &&
      (!t ||
        g.groupCode?.toLowerCase().includes(t) ||
        g.period?.toLowerCase().includes(t))
    );
  });

  const handleFiltroChange = useCallback((e) => {
    setFiltros((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.studentId || !form.groupId) {
      setFormError("Selecciona un alumno y un grupo.");
      return;
    }
    setFormError("");
    accionCrear.mutate();
  };

  const abrirModal = () => {
    setModal(true);
    setFormError("");
    setCarreraForm("");
    setForm({ studentId: "", groupId: "" });
  };

  return (
    <ContenedorAnimado
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: "easeOut" }}
      className="space-y-8"
    >
      {/* ── Encabezado ── */}
      <motion.header
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <h2 className="titulo-seccion">Inscripciones</h2>
          <p className="descripcion-suave mt-1 max-w-xl">
            Administra las inscripciones de alumnos a grupos. Puedes crear, dar de baja o reactivar inscripciones.
          </p>
        </div>
        <button
          onClick={abrirModal}
          className="boton-principal shrink-0"
        >
          + Nueva inscripción
        </button>
      </motion.header>

      {/* ── Filtros ── */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.05 }}
        className="tarjeta-suave flex flex-wrap gap-4 p-4"
      >
        <select
          name="status"
          value={filtros.status}
          onChange={handleFiltroChange}
          className="w-40 rounded-xl border border-slate-200 dark:border-oscuro-200/60 bg-white dark:bg-oscuro-300 px-3 py-2 text-sm font-medium text-slate-700 dark:text-neutro-200 outline-none focus:border-primario-500 focus:ring-2 focus:ring-primario-500/20 transition"
        >
          <option value="">Todos los estados</option>
          <option value="active">Activas</option>
          <option value="dropped">Bajas</option>
        </select>

        <select
          name="groupId"
          value={filtros.groupId}
          onChange={handleFiltroChange}
          className="min-w-[200px] flex-1 rounded-xl border border-slate-200 dark:border-oscuro-200/60 bg-white dark:bg-oscuro-300 px-3 py-2 text-sm font-medium text-slate-700 dark:text-neutro-200 outline-none focus:border-primario-500 focus:ring-2 focus:ring-primario-500/20 transition"
        >
          <option value="">Todos los grupos</option>
          {grupos.map((g) => (
            <option key={g._id} value={g._id}>
              {g.groupCode} {g.period ? `— ${g.period}` : ""}
            </option>
          ))}
        </select>

        <button
          onClick={() => setFiltros({ studentId: "", groupId: "", status: "" })}
          className="rounded-xl border border-slate-200 dark:border-oscuro-200/60 bg-white dark:bg-oscuro-300 px-4 py-2 text-sm font-medium text-slate-600 dark:text-neutro-300 transition hover:bg-slate-100 dark:hover:bg-oscuro-200"
        >
          Limpiar filtros
        </button>
      </motion.div>

      {/* ── Tabla ── */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.1 }}
        className="tarjeta-suave overflow-hidden"
      >
        <div className="border-b border-slate-200 dark:border-white/5 bg-white/90 dark:bg-transparent px-6 py-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-neutro-100">
            Lista de inscripciones
            {!isLoading && (
              <span className="ml-2 text-sm font-normal text-slate-400 dark:text-neutro-500">
                ({inscripciones.length})
              </span>
            )}
          </h3>
        </div>

        {isLoading && (
          <p className="px-6 py-8 text-sm text-slate-400 dark:text-neutro-500">Cargando inscripciones...</p>
        )}
        {isError && (
          <p className="px-6 py-8 text-sm text-rose-500">Error al cargar las inscripciones.</p>
        )}
        {!isLoading && !isError && inscripciones.length === 0 && (
          <p className="px-6 py-8 text-sm text-slate-400 dark:text-neutro-500">No hay inscripciones con los filtros seleccionados.</p>
        )}

        {!isLoading && !isError && inscripciones.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/5 bg-slate-50 dark:bg-oscuro-300/60 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-neutro-400">
                  <th className="px-6 py-3">Alumno</th>
                  <th className="px-6 py-3">Matrícula</th>
                  <th className="px-6 py-3">Grupo</th>
                  <th className="px-6 py-3">Estado</th>
                  <th className="px-6 py-3">Fecha</th>
                  <th className="px-6 py-3">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {inscripciones.map((ins) => {
                  const alumno = ins.studentId;
                  const grupo = ins.groupId;
                  return (
                    <tr
                      key={ins._id}
                      className="border-b border-slate-100 dark:border-white/5 transition hover:bg-slate-50 dark:hover:bg-oscuro-300/50"
                    >
                      <td className="px-6 py-4 font-semibold text-slate-900 dark:text-neutro-100">
                        {alumno?.firstName} {alumno?.lastName}
                      </td>
                      <td className="px-6 py-4 text-slate-500 dark:text-neutro-400">
                        {alumno?.studentNumber ?? ins.studentId?._id ?? "—"}
                      </td>
                      <td className="px-6 py-4 text-slate-600 dark:text-neutro-300">
                        {grupo?.groupCode ?? "—"}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${ESTADO_BADGE[ins.status]}`}>
                          {ESTADO_LABEL[ins.status] ?? ins.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-slate-500 dark:text-neutro-400">
                        {ins.enrolledAt ? new Date(ins.enrolledAt).toLocaleDateString("es-MX") : "—"}
                      </td>
                      <td className="px-6 py-4">
                        {ins.status === "active" ? (
                          <button
                            onClick={() => accionBaja.mutate(ins._id)}
                            disabled={accionBaja.isPending}
                            className="rounded-lg border border-rose-400 dark:border-rose-700 px-3 py-1 text-xs font-semibold text-rose-600 dark:text-rose-400 transition hover:bg-rose-50 dark:hover:bg-rose-900/20"
                          >
                            Dar de baja
                          </button>
                        ) : (
                          <button
                            onClick={() => accionReactivar.mutate(ins._id)}
                            disabled={accionReactivar.isPending}
                            className="rounded-lg border border-emerald-400 dark:border-emerald-700 px-3 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 transition hover:bg-emerald-50 dark:hover:bg-emerald-900/20"
                          >
                            Reactivar
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>

      {/* ── Modal nueva inscripción ── */}
      <AnimatePresence>
        {modal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
            onClick={(e) => { if (e.target === e.currentTarget) setModal(false); }}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="w-full max-w-md rounded-2xl bg-white dark:bg-oscuro-100 border border-slate-200 dark:border-white/10 p-6 shadow-2xl"
            >
              <h3 className="text-lg font-semibold text-slate-900 dark:text-neutro-100">
                Nueva inscripción
              </h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-neutro-400">
                Selecciona la carrera, el grupo y el alumno.
              </p>

              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                {/* Carrera */}
                <div className="campo-formulario">
                  <label className="etiqueta-formulario">Carrera</label>
                  <select
                    className="w-full rounded-xl border border-slate-200 dark:border-oscuro-200/60 bg-white dark:bg-oscuro-300 px-3 py-2.5 text-sm text-slate-700 dark:text-neutro-200 outline-none focus:border-primario-500 focus:ring-2 focus:ring-primario-500/20 transition"
                    value={carreraForm}
                    onChange={(e) => { setCarreraForm(e.target.value); setForm({ studentId: "", groupId: "" }); }}
                  >
                    <option value="">— Seleccionar carrera —</option>
                    {carreras.map((c) => (
                      <option key={c._id} value={c._id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                {/* Grupo */}
                <div className="campo-formulario">
                  <label className="etiqueta-formulario">Grupo</label>
                  <select
                    className="w-full rounded-xl border border-slate-200 dark:border-oscuro-200/60 bg-white dark:bg-oscuro-300 px-3 py-2.5 text-sm text-slate-700 dark:text-neutro-200 outline-none focus:border-primario-500 focus:ring-2 focus:ring-primario-500/20 transition disabled:opacity-50"
                    value={form.groupId}
                    onChange={(e) => setForm((p) => ({ ...p, groupId: e.target.value }))}
                    required
                    disabled={!carreraForm}
                  >
                    <option value="">{carreraForm ? "— Seleccionar grupo —" : "Primero selecciona una carrera"}</option>
                    {gruposFiltrados.map((g) => (
                      <option key={g._id} value={g._id}>
                        {g.groupCode}{g.period ? ` — ${g.period}` : ""}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Alumno */}
                <div className="campo-formulario">
                  <label className="etiqueta-formulario">Alumno</label>
                  <select
                    className="w-full rounded-xl border border-slate-200 dark:border-oscuro-200/60 bg-white dark:bg-oscuro-300 px-3 py-2.5 text-sm text-slate-700 dark:text-neutro-200 outline-none focus:border-primario-500 focus:ring-2 focus:ring-primario-500/20 transition disabled:opacity-50"
                    value={form.studentId}
                    onChange={(e) => setForm((p) => ({ ...p, studentId: e.target.value }))}
                    required
                    disabled={!carreraForm}
                  >
                    <option value="">{carreraForm ? "— Seleccionar alumno —" : "Primero selecciona una carrera"}</option>
                    {alumnosFiltrados.map((a) => (
                      <option key={a._id} value={a._id}>
                        {a.firstName} {a.lastName} · {a.studentNumber}
                      </option>
                    ))}
                  </select>
                </div>

                {formError && (
                  <p className="text-sm font-medium text-rose-500">{formError}</p>
                )}

                <div className="flex gap-3 pt-2">
                  <button type="submit" className="boton-principal flex-1" disabled={accionCrear.isPending}>
                    {accionCrear.isPending ? "Guardando..." : "Inscribir"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setModal(false)}
                    className="flex-1 rounded-xl border border-slate-200 dark:border-oscuro-200/60 bg-white dark:bg-oscuro-300 px-4 py-3 text-sm font-semibold text-slate-600 dark:text-neutro-300 transition hover:bg-slate-100 dark:hover:bg-oscuro-200"
                  >
                    Cancelar
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </ContenedorAnimado>
  );
};

export default Inscripciones;
