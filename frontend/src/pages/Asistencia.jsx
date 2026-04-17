import React, { useState, useEffect, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import * as attendanceService from "../services/attendanceService";
import * as groupsService from "../services/groupsService";
import { useAuth } from "../hooks/useAuth";

const ESTADOS = ["present", "late", "absent"];

const ESTADO_LABEL = {
    present: "Presente",
    late: "Retardo",
    absent: "Ausente",
};

const ESTADO_STYLE = {
    present: "bg-emerald-100 text-emerald-700",
    absent: "bg-red-100 text-red-700",
    late: "bg-amber-100 text-amber-700",
};

const ESTADO_DOT = {
    present: "bg-emerald-500",
    late: "bg-amber-500",
    absent: "bg-red-500",
};

const Asistencia = () => {
    const { user } = useAuth();
    const isCoord = user?.role === "coordinator";
    const isTeacher = user?.role === "teacher";

    // â”€â”€ Estado para el flujo de registro (maestro) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    const [grupos, setGrupos] = useState([]);
    const [grupoId, setGrupoId] = useState("");
    const [enrollments, setEnrollments] = useState([]);
    const [estados, setEstados] = useState({});
    const [fecha, setFecha] = useState(new Date().toISOString().slice(0, 10));
    const [guardando, setGuardando] = useState(false);
    const [exitoMsg, setExitoMsg] = useState("");

    // â”€â”€ Estado historial â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    const [historial, setHistorial] = useState([]);
    const [loadingHist, setLoadingHist] = useState(true);
    const [tabActiva, setTabActiva] = useState(isTeacher ? "registro" : "historial");

    // â”€â”€ Filtros del historial â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    const [filtroTexto, setFiltroTexto] = useState("");
    const [filtroGrupo, setFiltroGrupo] = useState("");
    const [filtroEstado, setFiltroEstado] = useState("");
    const [filtroFechaDesde, setFiltroFechaDesde] = useState("");
    const [filtroFechaHasta, setFiltroFechaHasta] = useState("");
    const [paginaActual, setPaginaActual] = useState(1);
    const POR_PAGINA = 20;

    // â”€â”€ Carga de grupos â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    const cargarGrupos = useCallback(async () => {
        try {
            const res = await groupsService.getGroups();
            setGrupos(res || []);
        } catch { setGrupos([]); }
    }, []);

    // â”€â”€ Carga del historial â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    const cargarHistorial = useCallback(async () => {
        setLoadingHist(true);
        try {
            const res = await attendanceService.getAttendance();
            setHistorial(res || []);
        } catch { setHistorial([]); }
        finally { setLoadingHist(false); }
    }, []);

    useEffect(() => {
        if (isTeacher || isCoord) cargarGrupos();
        cargarHistorial();
    }, [isTeacher, isCoord, cargarGrupos, cargarHistorial]);

    // â”€â”€ Al seleccionar grupo, cargar alumnos/inscripciones â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    useEffect(() => {
        if (!grupoId) { setEnrollments([]); setEstados({}); return; }
        groupsService.getGroupStudents(grupoId)
            .then((res) => {
                const raw = Array.isArray(res) ? res : (res.students ?? res.data ?? []);
                const mapped = raw.map((e) => {
                    const stu = e.studentId ?? e;
                    return {
                        enrollmentId: e._id,
                        studentId: stu._id ?? stu.id,
                        nombre: stu.firstName,
                        apellido: stu.lastName,
                        matricula: stu.studentNumber,
                    };
                });
                setEnrollments(mapped);
                setEstados(Object.fromEntries(mapped.map((e) => [e.enrollmentId, "present"])));
            })
            .catch(() => { setEnrollments([]); setEstados({}); });
    }, [grupoId]);

    const toggleEstado = (enrollmentId, estado) =>
        setEstados((prev) => ({ ...prev, [enrollmentId]: estado }));

    // â”€â”€ Registrar asistencia en bulk â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    const handleRegistrar = async () => {
        if (!grupoId || enrollments.length === 0) return;
        setGuardando(true);
        setExitoMsg("");
        try {
            const records = enrollments.map((e) => ({
                studentId: e.studentId,
                enrollmentId: e.enrollmentId,
                status: estados[e.enrollmentId] ?? "absent",
            }));
            await attendanceService.markAttendance({ groupId: grupoId, date: fecha, records });
            setExitoMsg(`âœ… Asistencia registrada para ${enrollments.length} alumnos.`);
            cargarHistorial();
        } catch (err) {
            setExitoMsg("âŒ " + (err?.response?.data?.message ?? "Error al registrar."));
        } finally { setGuardando(false); }
    };

    // â”€â”€ Grupos Ãºnicos presentes en el historial (para filtro) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    const gruposHistorial = useMemo(() => {
        const seen = new Map();
        for (const r of historial) {
            const grp = r.groupId ?? {};
            const id = grp._id ?? r.groupId;
            if (id && !seen.has(id)) seen.set(id, grp.groupCode ?? grp.name ?? id);
        }
        return [...seen.entries()].map(([id, label]) => ({ id, label }));
    }, [historial]);

    // â”€â”€ Historial filtrado â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    const historialFiltrado = useMemo(() => {
        const texto = filtroTexto.trim().toLowerCase();
        return historial.filter((r) => {
            const stu = r.studentId ?? {};
            const grp = r.groupId ?? {};
            const nombreCompleto = `${stu.firstName ?? ""} ${stu.lastName ?? ""} ${stu.studentNumber ?? ""}`.toLowerCase();
            if (texto && !nombreCompleto.includes(texto)) return false;
            if (filtroGrupo) {
                const gId = grp._id ?? r.groupId;
                if (String(gId) !== filtroGrupo) return false;
            }
            if (filtroEstado && r.status !== filtroEstado) return false;
            if (filtroFechaDesde) {
                const d = r.date ? new Date(r.date) : null;
                if (!d || d < new Date(filtroFechaDesde)) return false;
            }
            if (filtroFechaHasta) {
                const d = r.date ? new Date(r.date) : null;
                if (!d || d > new Date(filtroFechaHasta + "T23:59:59")) return false;
            }
            return true;
        });
    }, [historial, filtroTexto, filtroGrupo, filtroEstado, filtroFechaDesde, filtroFechaHasta]);

    // Resetear pÃ¡gina cuando cambia un filtro
    useEffect(() => { setPaginaActual(1); }, [filtroTexto, filtroGrupo, filtroEstado, filtroFechaDesde, filtroFechaHasta]);

    const totalPaginas = Math.ceil(historialFiltrado.length / POR_PAGINA);
    const historialPagina = historialFiltrado.slice((paginaActual - 1) * POR_PAGINA, paginaActual * POR_PAGINA);

    // â”€â”€ EstadÃ­sticas del historial filtrado â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    const stats = useMemo(() => ({
        total: historialFiltrado.length,
        present: historialFiltrado.filter((r) => r.status === "present").length,
        late: historialFiltrado.filter((r) => r.status === "late").length,
        absent: historialFiltrado.filter((r) => r.status === "absent").length,
    }), [historialFiltrado]);

    const hayFiltros = filtroTexto || filtroGrupo || filtroEstado || filtroFechaDesde || filtroFechaHasta;
    const limpiarFiltros = () => {
        setFiltroTexto(""); setFiltroGrupo(""); setFiltroEstado("");
        setFiltroFechaDesde(""); setFiltroFechaHasta("");
    };

    return (
        <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="space-y-6">
            <div>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-neutro-100">Asistencia</h2>
                <p className="text-sm text-slate-500 dark:text-neutro-400 mt-0.5">
                    {isTeacher ? "Registra y consulta la asistencia de tus grupos" : "Historial de asistencia del sistema"}
                </p>
            </div>

            {/* Tabs */}
            {isTeacher && (
                <div className="flex gap-2">
                    {[["registro", "Registrar"], ["historial", "Historial"]].map(([t, l]) => (
                        <button key={t} onClick={() => setTabActiva(t)} className={`rounded-xl px-5 py-2.5 text-sm font-semibold transition ${tabActiva === t ? "bg-primario-500 text-white shadow-lg shadow-primario-500/25" : "bg-white border border-slate-200 dark:border-oscuro-200/60 text-slate-600 dark:text-neutro-300 hover:bg-slate-100 dark:bg-oscuro-300"}`}>
                            {l}
                        </button>
                    ))}
                </div>
            )}

            {/* Tab: Registro */}
            {tabActiva === "registro" && isTeacher && (
                <div className="tarjeta-suave p-6 space-y-5">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-neutro-400">Grupo</label>
                            <select value={grupoId} onChange={(e) => setGrupoId(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-oscuro-200/60 bg-slate-100 dark:bg-oscuro-300 px-3 py-2.5 text-sm text-slate-900 dark:text-neutro-100 outline-none focus:border-primario-500 focus:ring-2 focus:ring-primario-500/20">
                                <option value="">Selecciona un grupoâ€¦</option>
                                {grupos.map((g) => (
                                    <option key={g._id} value={g._id}>{g.groupCode ?? g.name ?? g._id}{g.period ? ` â€“ ${g.period}` : ""}</option>
                                ))}
                            </select>
                        </div>
                        <div className="space-y-1.5">
                            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-neutro-400">Fecha</label>
                            <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} max={new Date().toISOString().slice(0, 10)} className="w-full rounded-xl border border-slate-200 dark:border-oscuro-200/60 bg-slate-100 dark:bg-oscuro-300 px-3 py-2.5 text-sm text-slate-900 dark:text-neutro-100 outline-none focus:border-primario-500 focus:ring-2 focus:ring-primario-500/20" />
                        </div>
                    </div>

                    {enrollments.length > 0 ? (
                        <>
                            {/* Acciones rÃ¡pidas */}
                            <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs text-slate-400 dark:text-neutro-500 mr-1">Marcar todos:</span>
                                {ESTADOS.map((est) => (
                                    <button key={est} onClick={() => setEstados(Object.fromEntries(enrollments.map((e) => [e.enrollmentId, est])))}
                                        className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${ESTADO_STYLE[est]}`}>
                                        {ESTADO_LABEL[est]}
                                    </button>
                                ))}
                            </div>

                            <div className="space-y-2">
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-neutro-500">{enrollments.length} alumnos</p>
                                {enrollments.map((e, i) => (
                                    <motion.div key={e.enrollmentId} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}
                                        className="flex items-center justify-between rounded-xl bg-slate-100 dark:bg-oscuro-300 px-4 py-3 gap-3">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <span className={`w-2 h-2 rounded-full flex-shrink-0 ${ESTADO_DOT[estados[e.enrollmentId]] ?? "bg-slate-300"}`} />
                                            <div className="min-w-0">
                                                <p className="text-sm font-semibold text-slate-900 dark:text-neutro-100 truncate">{e.nombre} {e.apellido}</p>
                                                <p className="text-xs font-mono text-slate-400 dark:text-neutro-500">{e.matricula}</p>
                                            </div>
                                        </div>
                                        <div className="flex gap-1.5 flex-shrink-0">
                                            {ESTADOS.map((est) => (
                                                <button key={est} onClick={() => toggleEstado(e.enrollmentId, est)}
                                                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${estados[e.enrollmentId] === est ? ESTADO_STYLE[est] + " ring-2 ring-offset-1 ring-current" : "bg-slate-200 text-slate-500 dark:text-neutro-400 hover:bg-slate-300"}`}>
                                                    {ESTADO_LABEL[est]}
                                                </button>
                                            ))}
                                        </div>
                                    </motion.div>
                                ))}
                            </div>

                            {exitoMsg && (
                                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className={`rounded-xl px-4 py-3 text-sm font-medium ${exitoMsg.startsWith("âœ…") ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"}`}>
                                    {exitoMsg}
                                </motion.div>
                            )}

                            <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }} onClick={handleRegistrar} disabled={guardando}
                                className="w-full rounded-xl bg-gradient-to-r from-primario-500 to-esmeralda-600 py-3 text-sm font-bold text-white shadow-lg hover:opacity-90 disabled:opacity-60 transition">
                                {guardando ? "Registrandoâ€¦" : "Guardar asistencia"}
                            </motion.button>
                        </>
                    ) : grupoId ? (
                        <p className="text-center text-sm text-slate-500 dark:text-neutro-400 py-8">Sin alumnos inscritos en este grupo</p>
                    ) : (
                        <p className="text-center text-sm text-slate-500 dark:text-neutro-400 py-8">Selecciona un grupo para comenzar</p>
                    )}
                </div>
            )}

            {/* Tab: Historial */}
            {tabActiva === "historial" && (
                <div className="space-y-4">
                    {/* Tarjeta de filtros */}
                    <div className="tarjeta-suave p-4 space-y-3">
                        {/* BÃºsqueda de texto + botÃ³n limpiar */}
                        <div className="flex gap-2 flex-wrap items-center">
                            <div className="relative flex-1 min-w-[200px]">
                                <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-neutro-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z" /></svg>
                                <input
                                    type="text"
                                    placeholder="Buscar alumno por nombre o matrÃ­culaâ€¦"
                                    value={filtroTexto}
                                    onChange={(e) => setFiltroTexto(e.target.value)}
                                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-oscuro-200/60 bg-slate-100 dark:bg-oscuro-300 text-sm text-slate-900 dark:text-neutro-100 outline-none focus:border-primario-500 focus:ring-2 focus:ring-primario-500/20"
                                />
                            </div>
                            {hayFiltros && (
                                <button onClick={limpiarFiltros} className="text-xs font-semibold text-primario-500 dark:text-esmeralda-500 hover:underline whitespace-nowrap">
                                    Limpiar filtros
                                </button>
                            )}
                        </div>

                        {/* Filtros secundarios */}
                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                            {/* Grupo */}
                            <div className="space-y-1">
                                <label className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-neutro-500">Grupo</label>
                                <select value={filtroGrupo} onChange={(e) => setFiltroGrupo(e.target.value)}
                                    className="w-full rounded-xl border border-slate-200 dark:border-oscuro-200/60 bg-slate-100 dark:bg-oscuro-300 px-3 py-2 text-sm text-slate-900 dark:text-neutro-100 outline-none focus:border-primario-500 focus:ring-2 focus:ring-primario-500/20">
                                    <option value="">Todos los grupos</option>
                                    {gruposHistorial.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}
                                </select>
                            </div>
                            {/* Estado */}
                            <div className="space-y-1">
                                <label className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-neutro-500">Estado</label>
                                <select value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)}
                                    className="w-full rounded-xl border border-slate-200 dark:border-oscuro-200/60 bg-slate-100 dark:bg-oscuro-300 px-3 py-2 text-sm text-slate-900 dark:text-neutro-100 outline-none focus:border-primario-500 focus:ring-2 focus:ring-primario-500/20">
                                    <option value="">Todos los estados</option>
                                    {ESTADOS.map((e) => <option key={e} value={e}>{ESTADO_LABEL[e]}</option>)}
                                </select>
                            </div>
                            {/* Fecha desde */}
                            <div className="space-y-1">
                                <label className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-neutro-500">Desde</label>
                                <input type="date" value={filtroFechaDesde} onChange={(e) => setFiltroFechaDesde(e.target.value)}
                                    className="w-full rounded-xl border border-slate-200 dark:border-oscuro-200/60 bg-slate-100 dark:bg-oscuro-300 px-3 py-2 text-sm text-slate-900 dark:text-neutro-100 outline-none focus:border-primario-500 focus:ring-2 focus:ring-primario-500/20" />
                            </div>
                            {/* Fecha hasta */}
                            <div className="space-y-1">
                                <label className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-neutro-500">Hasta</label>
                                <input type="date" value={filtroFechaHasta} onChange={(e) => setFiltroFechaHasta(e.target.value)}
                                    className="w-full rounded-xl border border-slate-200 dark:border-oscuro-200/60 bg-slate-100 dark:bg-oscuro-300 px-3 py-2 text-sm text-slate-900 dark:text-neutro-100 outline-none focus:border-primario-500 focus:ring-2 focus:ring-primario-500/20" />
                            </div>
                        </div>

                        {/* EstadÃ­sticas de resultados */}
                        {!loadingHist && (
                            <div className="flex flex-wrap gap-3 pt-1">
                                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-neutro-400">
                                    <span className="font-bold text-slate-700 dark:text-neutro-200">{stats.total}</span> registros
                                </div>
                                <div className="flex items-center gap-1.5 text-xs">
                                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                                    <span className="font-semibold text-emerald-700">{stats.present}</span>
                                    <span className="text-slate-500 dark:text-neutro-400">presentes</span>
                                </div>
                                <div className="flex items-center gap-1.5 text-xs">
                                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                                    <span className="font-semibold text-amber-700">{stats.late}</span>
                                    <span className="text-slate-500 dark:text-neutro-400">retardos</span>
                                </div>
                                <div className="flex items-center gap-1.5 text-xs">
                                    <span className="w-2 h-2 rounded-full bg-red-500" />
                                    <span className="font-semibold text-red-700">{stats.absent}</span>
                                    <span className="text-slate-500 dark:text-neutro-400">ausentes</span>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Tabla */}
                    <div className="tarjeta-suave overflow-hidden">
                        {loadingHist ? (
                            <div className="flex justify-center py-16"><div className="loading-spinner" /></div>
                        ) : historialFiltrado.length === 0 ? (
                            <div className="flex flex-col items-center py-16 text-center gap-3">
                                <span className="text-5xl">{hayFiltros ? "ðŸ”" : "ðŸ“‹"}</span>
                                <p className="font-semibold text-slate-700 dark:text-neutro-200">
                                    {hayFiltros ? "Sin resultados para estos filtros" : "Sin registros"}
                                </p>
                                {hayFiltros && (
                                    <button onClick={limpiarFiltros} className="text-xs text-primario-500 dark:text-esmeralda-500 hover:underline">
                                        Limpiar filtros
                                    </button>
                                )}
                            </div>
                        ) : (
                            <>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm">
                                        <thead>
                                            <tr className="border-b border-slate-200 dark:border-oscuro-200/60/50 bg-slate-100 dark:bg-oscuro-300/80">
                                                {["Alumno", "Grupo", "Fecha", "Estado"].map((h) => (
                                                    <th key={h} className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-neutro-400">{h}</th>
                                                ))}
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                            {historialPagina.map((r, i) => {
                                                const stu = r.studentId ?? {};
                                                const grp = r.groupId ?? {};
                                                return (
                                                    <motion.tr key={r._id ?? i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.015 }}
                                                        className="hover:bg-slate-100/60 dark:bg-oscuro-300/60 transition">
                                                        <td className="px-4 py-3 font-medium text-slate-800 dark:text-neutro-100">
                                                            <div className="flex items-center gap-2">
                                                                <span className={`w-2 h-2 rounded-full flex-shrink-0 ${ESTADO_DOT[r.status] ?? "bg-slate-300"}`} />
                                                                <span>{stu.firstName ?? "â€“"} {stu.lastName ?? ""}</span>
                                                                {stu.studentNumber && <span className="font-mono text-xs text-slate-400 dark:text-neutro-500">{stu.studentNumber}</span>}
                                                            </div>
                                                        </td>
                                                        <td className="px-4 py-3 text-slate-600 dark:text-neutro-300 font-mono text-xs">{grp.groupCode ?? grp.name ?? r.groupId ?? "â€“"}</td>
                                                        <td className="px-4 py-3 text-slate-600 dark:text-neutro-300 text-xs">{r.date ? new Date(r.date).toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "numeric" }) : "â€“"}</td>
                                                        <td className="px-4 py-3">
                                                            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold ${ESTADO_STYLE[r.status] ?? "bg-slate-100 text-slate-600 dark:text-neutro-300"}`}>
                                                                {ESTADO_LABEL[r.status] ?? r.status ?? "â€“"}
                                                            </span>
                                                        </td>
                                                    </motion.tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>

                                {/* PaginaciÃ³n */}
                                {totalPaginas > 1 && (
                                    <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200 dark:border-oscuro-200/60/50">
                                        <p className="text-xs text-slate-500 dark:text-neutro-400">
                                            PÃ¡gina {paginaActual} de {totalPaginas} â€” {historialFiltrado.length} registros
                                        </p>
                                        <div className="flex gap-1.5">
                                            <button onClick={() => setPaginaActual((p) => Math.max(1, p - 1))} disabled={paginaActual === 1}
                                                className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-oscuro-200/60 text-slate-600 dark:text-neutro-300 hover:bg-slate-100 dark:bg-oscuro-300 disabled:opacity-40 transition">
                                                â† Anterior
                                            </button>
                                            <button onClick={() => setPaginaActual((p) => Math.min(totalPaginas, p + 1))} disabled={paginaActual === totalPaginas}
                                                className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-oscuro-200/60 text-slate-600 dark:text-neutro-300 hover:bg-slate-100 dark:bg-oscuro-300 disabled:opacity-40 transition">
                                                Siguiente â†’
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                </div>
            )}
        </motion.section>
    );
};

export default Asistencia;


