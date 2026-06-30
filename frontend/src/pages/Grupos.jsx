import React, { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import * as groupsService from "../services/groupsService";
import * as studentsService from "../services/studentsService";
import * as classroomsService from "../services/classroomsService";
import { getCareers } from "../services/careersService";
import { useAuth } from "../hooks/useAuth";
import { Modal, FormError, FormActions, SearchInput, EmptyState, LoadingSpinner, FIELD_CLASSES, LABEL_CLASSES } from "../components/ui";

const EMPTY_FORM = { groupCode: "", period: "", capacity: 30, classroom: "", careerId: "" };

const Grupos = () => {
    const { user } = useAuth();
    const isCoord = user?.role === "coordinator";

    const [grupos, setGrupos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [busqueda, setBusqueda] = useState("");
    const [modalGrupo, setModalGrupo] = useState(null);
    const [grupoSeleccionado, setGrupoSeleccionado] = useState(null);
    const [alumnos, setAlumnos] = useState([]);
    const [alumnosBuscados, setAlumnosBuscados] = useState([]);
    const [busqAlumno, setBusqAlumno] = useState("");
    const [form, setForm] = useState(EMPTY_FORM);
    const [saving, setSaving] = useState(false);
    const [formError, setFormError] = useState("");
    const [tab, setTab] = useState("info");

    const [espacios, setEspacios] = useState([]);
    const [carreras, setCarreras] = useState([]);

    const cargarGrupos = useCallback(async () => {
        setLoading(true);
        try {
            const res = await groupsService.getGroups();
            setGrupos(res || []);
        } finally {
            setLoading(false);
        }
    }, [user]);

    useEffect(() => { cargarGrupos(); }, [cargarGrupos]);

    const cargarCatalogos = useCallback(async () => {
        try {
            const [resEspacios, resCarreras] = await Promise.all([
                classroomsService.getClassrooms().catch(() => []),
                getCareers().catch(() => []),
            ]);
            setEspacios(resEspacios || []);
            setCarreras(resCarreras || []);
        } catch { /* ignorar */ }
    }, []);

    const abrirDetalle = async (g) => {
        setGrupoSeleccionado(g);
        setTab("info");
        setModalGrupo("detalle");
        try {
            const res = await groupsService.getGroupStudents(g._id);
            const raw = Array.isArray(res) ? res : (res.students ?? res.data ?? []);
            const mapped = raw.map((e) => {
                const stu = e.studentId ?? e;
                return { _id: stu._id ?? stu.id, firstName: stu.firstName, lastName: stu.lastName, studentNumber: stu.studentNumber };
            });
            setAlumnos(mapped);
        } catch { setAlumnos([]); }
    };

    const abrirCrear = async () => {
        setForm(EMPTY_FORM);
        setFormError("");
        setGrupoSeleccionado(null);
        setModalGrupo("form");
        await cargarCatalogos();
    };

    const abrirEditar = async (g) => {
        setGrupoSeleccionado(g);
        setForm({
            groupCode: g.groupCode ?? "",
            period: g.period ?? "",
            capacity: g.capacity ?? 30,
            classroom: g.classroom ?? "",
            careerId: g.careerId?._id ?? g.careerId ?? "",
        });
        setFormError("");
        setModalGrupo("form");
        await cargarCatalogos();
    };

    const handleGuardar = async (e) => {
        e.preventDefault(); setSaving(true); setFormError("");
        try {
            const payload = {
                groupCode: form.groupCode,
                period: form.period,
                capacity: Number(form.capacity),
                classroom: form.classroom,
                careerId: form.careerId,
            };
            if (grupoSeleccionado) await groupsService.updateGroup(grupoSeleccionado._id, payload);
            else await groupsService.createGroup(payload);
            setModalGrupo(null);
            cargarGrupos();
        } catch (err) { setFormError(err?.response?.data?.message ?? "Error al guardar."); }
        finally { setSaving(false); }
    };

    const handleEliminar = async (g) => {
        if (!window.confirm(`¿Eliminar el grupo "${g.groupCode ?? g.firstName}"?`)) return;
        try { await groupsService.deleteGroup(g._id); cargarGrupos(); }
        catch { alert("No se pudo eliminar el grupo."); }
    };

    const buscarAlumnos = useCallback(async (q) => {
        if (!q) { setAlumnosBuscados([]); return; }
        try {
            const careerId = grupoSeleccionado?.careerId?._id ?? grupoSeleccionado?.careerId;
            const params = { search: q };
            if (careerId) params.careerId = careerId;
            const res = await studentsService.getStudents(params);
            setAlumnosBuscados(Array.isArray(res) ? res : (res.data ?? res.students ?? []));
        } catch { setAlumnosBuscados([]); }
    }, [grupoSeleccionado]);

    useEffect(() => {
        const t = setTimeout(() => buscarAlumnos(busqAlumno), 400);
        return () => clearTimeout(t);
    }, [busqAlumno, buscarAlumnos]);

    const inscribir = async (studentId) => {
        try {
            await groupsService.enrollStudentInGroup(grupoSeleccionado._id, studentId);
            const res = await groupsService.getGroupStudents(grupoSeleccionado._id);
            const raw = Array.isArray(res) ? res : (res.students ?? res.data ?? []);
            setAlumnos(raw.map((e) => {
                const stu = e.studentId ?? e;
                return { _id: stu._id ?? stu.id, firstName: stu.firstName, lastName: stu.lastName, studentNumber: stu.studentNumber };
            }));
            setBusqAlumno("");
            setAlumnosBuscados([]);
        } catch (err) { alert(err?.response?.data?.message ?? "No se pudo inscribir."); }
    };

    const desinscribir = async (studentId) => {
        if (!window.confirm("¿Quitar este alumno del grupo?")) return;
        try {
            await groupsService.removeStudentFromGroup(grupoSeleccionado._id, studentId);
            setAlumnos((prev) => prev.filter((a) => a._id !== studentId));
        } catch { alert("No se pudo quitar al alumno."); }
    };

    const filtrados = grupos.filter((g) =>
        !busqueda ||
        g.groupCode?.toLowerCase().includes(busqueda.toLowerCase()) ||
        g.period?.toLowerCase().includes(busqueda.toLowerCase()) ||
        g.careerId?.name?.toLowerCase().includes(busqueda.toLowerCase())
    );

    return (
        <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-neutro-100">{isCoord ? "Grupos" : "Mis Grupos"}</h2>
                    <p className="text-sm text-slate-500 dark:text-neutro-400 mt-0.5">{grupos.length} grupo{grupos.length !== 1 ? "s" : ""} encontrado{grupos.length !== 1 ? "s" : ""}</p>
                </div>
                {isCoord && (
                    <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} onClick={abrirCrear} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primario-500 to-esmeralda-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-primario-500/25 hover:opacity-90 transition">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
                        Nuevo grupo
                    </motion.button>
                )}
            </div>

            <SearchInput value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar por grupo o cuatrimestre…" />

            {loading ? (
                <LoadingSpinner />
            ) : filtrados.length === 0 ? (
                <EmptyState emoji="📂" title="Sin grupos" />
            ) : (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {filtrados.map((g, i) => {
                        return (
                            <motion.article key={g._id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} className="tarjeta-suave flex flex-col gap-3 p-5 cursor-pointer hover:shadow-lg transition" onClick={() => abrirDetalle(g)}>
                                <div className="flex items-start justify-between gap-2">
                                    <div>
                                        <p className="font-bold text-slate-900 dark:text-neutro-100">{g.groupCode}</p>
                                        <p className="text-xs text-slate-500 dark:text-neutro-400 mt-0.5">{g.period}</p>
                                        {g.careerId?.name && <p className="text-xs text-primario-500 dark:text-esmeralda-500 font-medium mt-0.5">{g.careerId.name}</p>}
                                    </div>
                                    <span className="flex-shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase bg-slate-100 dark:bg-oscuro-300 text-slate-600 dark:text-neutro-300">
                                        Cap. {g.capacity}
                                    </span>
                                </div>
                                <div className="flex flex-wrap gap-2 text-xs">
                                    {g.classroom && <span className="rounded-lg bg-slate-100 dark:bg-oscuro-300 px-2.5 py-1 text-slate-600 dark:text-neutro-300">Aula {g.classroom}</span>}
                                </div>
                                {isCoord && (
                                    <div className="flex gap-2 pt-2 border-t border-slate-200 dark:border-oscuro-200/60/50" onClick={(e) => e.stopPropagation()}>
                                        <button onClick={() => abrirEditar(g)} className="flex-1 rounded-lg py-1.5 text-xs font-semibold text-primario-500 dark:text-esmeralda-500 hover:bg-primario-500/20 transition">Editar</button>
                                        <button onClick={() => handleEliminar(g)} className="flex-1 rounded-lg py-1.5 text-xs font-semibold text-red-500 hover:bg-red-50 transition">Eliminar</button>
                                    </div>
                                )}
                            </motion.article>
                        );
                    })}
                </div>
            )}

            {modalGrupo === "detalle" && grupoSeleccionado && (
                <Modal title={grupoSeleccionado.groupCode ?? "Detalle"} onClose={() => setModalGrupo(null)} maxWidth="max-w-lg">
                    <div className="flex gap-2 mb-4">
                        {["info", "alumnos"].map((t) => (
                            <button key={t} onClick={() => setTab(t)} className={`flex-1 rounded-xl py-2 text-sm font-semibold capitalize transition ${tab === t ? "bg-primario-500 text-white" : "bg-slate-100 text-slate-600 dark:text-neutro-300 hover:bg-slate-200"}`}>
                                {t === "info" ? "Información" : `Alumnos (${alumnos.length})`}
                            </button>
                        ))}
                    </div>
                    {tab === "info" ? (
                        <dl className="space-y-3 text-sm">
                            {[
                                ["Código", grupoSeleccionado.groupCode],                                ["Carrera", grupoSeleccionado.careerId?.name],                                ["Período", grupoSeleccionado.period],
                                ["Aula", grupoSeleccionado.classroom],
                                ["Capacidad", grupoSeleccionado.capacity],
                            ].filter(([, v]) => v !== undefined && v !== null && v !== "").map(([k, v]) => (
                                <div key={k} className="flex gap-2"><dt className="w-28 flex-shrink-0 font-semibold text-slate-500 dark:text-neutro-400">{k}</dt><dd className="text-slate-800 dark:text-neutro-100">{v}</dd></div>
                            ))}
                        </dl>
                    ) : (
                        <div className="space-y-3">
                            {isCoord && (
                                <div className="relative">
                                    <svg className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-neutro-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z" /></svg>
                                    <input type="search" value={busqAlumno} onChange={(e) => setBusqAlumno(e.target.value)} placeholder="Buscar alumno para inscribir…" className="w-full rounded-xl border border-slate-200 dark:border-oscuro-200/60 bg-slate-100 dark:bg-oscuro-300 py-2 pl-9 pr-3 text-sm outline-none focus:border-primario-500 focus:ring-2 focus:ring-primario-500/20" />
                                    {alumnosBuscados.length > 0 && (
                                        <ul className="absolute left-0 right-0 top-full mt-1 z-10 rounded-xl border border-slate-200 dark:border-oscuro-200/60 bg-white dark:bg-oscuro-100 shadow-lg max-h-48 overflow-y-auto">
                                            {alumnosBuscados.map((a) => (
                                                <li key={a._id} className="flex items-center justify-between px-3 py-2 hover:bg-slate-100 dark:hover:bg-oscuro-300 transition">
                                                    <span className="text-sm font-medium text-slate-800 dark:text-neutro-100">{a.firstName} {a.lastName} <span className="text-xs text-slate-400 dark:text-neutro-500 font-mono ml-1">{a.studentNumber}</span></span>
                                                    <button onClick={() => inscribir(a._id)} className="rounded-lg bg-primario-500 px-2.5 py-1 text-xs font-bold text-white hover:opacity-80 transition">Inscribir</button>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </div>
                            )}
                            {alumnos.length === 0 ? (
                                <p className="text-center text-sm text-slate-500 dark:text-neutro-400 py-6">Sin alumnos inscritos</p>
                            ) : (
                                <ul className="space-y-2">
                                    {alumnos.map((a) => (
                                        <li key={a._id} className="flex items-center justify-between rounded-xl bg-slate-100 dark:bg-oscuro-300 px-3 py-2.5">
                                            <div>
                                                <p className="text-sm font-semibold text-slate-800 dark:text-neutro-100">{a.firstName} {a.lastName}</p>
                                                <p className="text-xs font-mono text-slate-400 dark:text-neutro-500">{a.studentNumber}</p>
                                            </div>
                                            {isCoord && (
                                                <button onClick={() => desinscribir(a._id)} className="rounded-lg px-2.5 py-1 text-xs font-semibold text-red-500 hover:bg-red-50 transition">Quitar</button>
                                            )}
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    )}
                </Modal>
            )}

            {modalGrupo === "form" && isCoord && (
                <Modal title={grupoSeleccionado ? "Editar grupo" : "Nuevo grupo"} onClose={() => setModalGrupo(null)} maxWidth="max-w-lg">
                    <form onSubmit={handleGuardar} className="space-y-4">
                        <div className="space-y-1">
                            <label className={LABEL_CLASSES}>Nombre del grupo</label>
                            <input value={form.groupCode} onChange={(e) => setForm((f) => ({ ...f, groupCode: e.target.value }))} placeholder="ISC-3A" required className={FIELD_CLASSES} />
                        </div>
                        <div className="space-y-1">
                            <label className={LABEL_CLASSES}>Carrera</label>
                            <select required value={form.careerId} onChange={(e) => setForm((f) => ({ ...f, careerId: e.target.value }))} className={FIELD_CLASSES}>
                                <option value="">Seleccionar carrera...</option>
                                {carreras.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
                            </select>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                                <label className={LABEL_CLASSES}>Período</label>
                                <input value={form.period} onChange={(e) => setForm((f) => ({ ...f, period: e.target.value }))} placeholder="2026-1" required className={FIELD_CLASSES} />
                            </div>
                            <div className="space-y-1">
                                <label className={LABEL_CLASSES}>Aula</label>
                                <select value={form.classroom} onChange={(e) => setForm((f) => ({ ...f, classroom: e.target.value }))} required className={FIELD_CLASSES}>
                                    <option value="">Selecciona un aula/laboratorio…</option>
                                    {espacios.map((esp) => (
                                        <option key={esp._id} value={esp.code}>
                                            {esp.code} - {esp.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                        <div className="space-y-1">
                            <label className={LABEL_CLASSES}>Capacidad</label>
                            <input type="number" min="1" max="100" value={form.capacity} onChange={(e) => setForm((f) => ({ ...f, capacity: e.target.value }))} className={FIELD_CLASSES} />
                        </div>
                        <FormError message={formError} />
                        <FormActions onCancel={() => setModalGrupo(null)} saving={saving} />
                    </form>
                </Modal>
            )}
        </motion.section>
    );
};

export default Grupos;
