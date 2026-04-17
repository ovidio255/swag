import React, { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { QRCodeSVG } from "qrcode.react";
import { useAuth } from "../../hooks/useAuth";
import sessionsService from "../../services/sessionsService";
import attendanceService from "../../services/attendanceService";
import { getEnrollments } from "../../services/enrollmentsService";
import api from "../../services/api";

const ESTADO_COLOR = {
    present: "bg-emerald-100 text-emerald-700",
    late: "bg-amber-100 text-amber-700",
    absent: "bg-red-100 text-red-700",
};
const ESTADO_LABEL = { present: "Presente", late: "Retardo", absent: "Ausente" };

const ClaseEnVivo = () => {
    const { sessionId } = useParams();
    const { user } = useAuth();
    const navigate = useNavigate();

    const [session, setSession] = useState(null);
    const [qrToken, setQrToken] = useState(null);
    const [lastScanned, setLastScanned] = useState(null);
    const [attendance, setAttendance] = useState([]);
    const [enrollments, setEnrollments] = useState([]);
    const [savingId, setSavingId] = useState(null);
    const [loadingSession, setLoadingSession] = useState(true);
    const [connected, setConnected] = useState(false);
    const [elapsed, setElapsed] = useState(0);
    const [error, setError] = useState(null);
    const [tabFiltro, setTabFiltro] = useState("todos"); // todos | sin | present | late | absent
    const [confirmEnd, setConfirmEnd] = useState(false);

    const sseRef = useRef(null);
    const timerRef = useRef(null);

    // Load session details and initial attendance
    useEffect(() => {
        if (!sessionId) return;
        setLoadingSession(true);
        Promise.all([
            sessionsService.getSessionById(sessionId),
            attendanceService.getAttendanceBySession(sessionId),
        ])
            .then(([sess, att]) => {
                setSession(sess);
                setAttendance(Array.isArray(att) ? att : []);
                setLoadingSession(false);
                // Load all enrolled students for this group
                const groupId = sess?.groupId?._id ?? sess?.groupId;
                if (groupId) {
                    getEnrollments({ groupId, status: 'active' })
                        .then((enrs) => setEnrollments(Array.isArray(enrs) ? enrs : []))
                        .catch(() => {});
                }
            })
            .catch(() => {
                setError("No se pudo cargar la sesión.");
                setLoadingSession(false);
            });
    }, [sessionId]);

    // Start class timer
    useEffect(() => {
        timerRef.current = setInterval(() => setElapsed((s) => s + 1), 1000);
        return () => clearInterval(timerRef.current);
    }, []);

    // Open SSE stream when session is loaded
    useEffect(() => {
        if (!session?.groupId?._id && !session?.groupId) return;
        const groupId = session.groupId?._id ?? session.groupId;
        const token = localStorage.getItem("swag_token");

        const url = `${attendanceService.streamQR(groupId)}`;
        // The backend checkAuth reads Authorization header, but SSE (EventSource) can't set headers.
        // We pass the token as query param (backend needs to support it for SSE, or use cookies).
        // Workaround: use fetch with SSE manually.
        const ctrl = new AbortController();
        const connect = async () => {
            try {
                const resp = await fetch(url, {
                    signal: ctrl.signal,
                    headers: {
                        Authorization: `Bearer ${token}`,
                        Accept: "text/event-stream",
                    },
                });
                if (!resp.ok) {
                    setError("No hay clase activa o no tienes permiso.");
                    return;
                }
                setConnected(true);
                const reader = resp.body.getReader();
                const decoder = new TextDecoder();
                let buffer = "";
                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;
                    buffer += decoder.decode(value, { stream: true });
                    const lines = buffer.split("\n\n");
                    buffer = lines.pop() ?? "";
                    for (const chunk of lines) {
                        const dataLine = chunk.split("\n").find((l) => l.startsWith("data:"));
                        if (!dataLine) continue;
                        try {
                            const payload = JSON.parse(dataLine.slice(5).trim());
                            if (payload.token) setQrToken(payload.token);
                            if (payload.lastScanned) {
                                setLastScanned(payload.lastScanned);
                                // Refresh attendance list
                                attendanceService
                                    .getAttendanceBySession(sessionId)
                                    .then((att) => setAttendance(Array.isArray(att) ? att : []))
                                    .catch(() => {});
                            }
                        } catch { /* malformed SSE frame */ }
                    }
                }
                setConnected(false);
            } catch (e) {
                if (!ctrl.signal.aborted) setError("Conexión SSE perdida.");
                setConnected(false);
            }
        };
        connect();
        sseRef.current = ctrl;
        return () => ctrl.abort();
    }, [session, sessionId]);

    // Mark a student manually — creates or updates the attendance record
    const handleManualStatus = async (studentId, enrollmentId, newStatus) => {
        setSavingId(studentId);
        try {
            // Check if a record already exists
            const existing = attendance.find(
                (r) => (r.studentId?._id ?? r.studentId) === studentId
            );
            if (existing?._id) {
                await attendanceService.updateAttendance(existing._id, { status: newStatus });
                setAttendance((prev) =>
                    prev.map((r) => (r._id === existing._id ? { ...r, status: newStatus } : r))
                );
            } else {
                // Create via bulk endpoint
                await attendanceService.markAttendanceBySession({
                    sessionId,
                    records: [{ studentId, enrollmentId, status: newStatus }],
                });
                // Refresh attendance list
                const updated = await attendanceService.getAttendanceBySession(sessionId);
                setAttendance(Array.isArray(updated) ? updated : []);
            }
        } catch { /* ignore */ } finally {
            setSavingId(null);
        }
    };

    const handleEndClass = async () => {
        try {
            await sessionsService.updateSessionStatus(sessionId, "completed");
            sseRef.current?.abort();
            setSession((prev) => prev ? { ...prev, status: "completed" } : prev);
            navigate(-1);
        } catch { /* ignore */ }
    };

    // Bulk mark all students
    const handleMarkAll = async (newStatus) => {
        const unmarked = listaCompleta.filter((r) => r.status !== newStatus);
        for (const r of unmarked) {
            await handleManualStatus(r.studentId, r.enrollmentId, newStatus);
        }
    };

    const fmtTime = (secs) => {
        if (secs <= 0) return "00:00";
        const h = Math.floor(secs / 3600);
        const m = Math.floor((secs % 3600) / 60);
        const s = secs % 60;
        return h > 0
            ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
            : `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    };

    // Compute session progress from startTime/endTime strings ("HH:MM")
    const sessionProgress = (() => {
        if (!session?.startTime || !session?.endTime) return null;
        const toMins = (t) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
        const now = new Date();
        const nowMins = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
        const start = toMins(session.startTime);
        const end   = toMins(session.endTime);
        const total = end - start;
        if (total <= 0) return null;
        const done = Math.max(0, nowMins - start);
        const left = Math.max(0, end - nowMins);
        const pct  = Math.min(100, (done / total) * 100);
        return { done: Math.round(done * 60), left: Math.round(left * 60), pct, over: nowMins > end };
    })();

    // Build unified list sorted: unmarked → present → late → absent
    const ORDER = { null: 0, undefined: 0, present: 1, late: 2, absent: 3 };
    const listaCompleta = enrollments
        .map((enr) => {
            const stu = enr.studentId ?? {};
            const stuId = stu._id ?? String(enr.studentId);
            const attRecord = attendance.find(
                (r) => (r.studentId?._id ?? r.studentId) === stuId
            );
            return {
                enrollmentId: enr._id,
                studentId: stuId,
                nombre: stu.firstName ? `${stu.firstName} ${stu.lastName ?? ""}` : "—",
                matricula: stu.studentNumber ?? "",
                status: attRecord?.status ?? null,
                attendanceId: attRecord?._id ?? null,
            };
        })
        .sort((a, b) => (ORDER[a.status] ?? 0) - (ORDER[b.status] ?? 0));

    const TAB_FILTROS = [
        { key: "todos",   label: "Todos",       count: listaCompleta.length },
        { key: "sin",     label: "Sin marcar",  count: listaCompleta.filter(r => !r.status).length },
        { key: "present", label: "Presentes",   count: listaCompleta.filter(r => r.status === "present").length },
        { key: "late",    label: "Retardos",    count: listaCompleta.filter(r => r.status === "late").length },
        { key: "absent",  label: "Ausentes",    count: listaCompleta.filter(r => r.status === "absent").length },
    ];

    const listaFiltrada = tabFiltro === "todos" ? listaCompleta
        : tabFiltro === "sin" ? listaCompleta.filter(r => !r.status)
        : listaCompleta.filter(r => r.status === tabFiltro);

    const present = listaCompleta.filter((r) => r.status === "present" || r.status === "late").length;
    const total = listaCompleta.length || attendance.length;

    if (loadingSession) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="loading-spinner" />
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex flex-col items-center gap-4 py-16 text-center">
                <p className="text-5xl">⚠️</p>
                <p className="font-semibold text-slate-700 dark:text-neutro-200">{error}</p>
                <button onClick={() => navigate(-1)} className="px-6 py-2 rounded-xl bg-slate-200 font-semibold">
                    Volver
                </button>
            </div>
        );
    }

    if (session?.status === "completed") {
        const grpDone = session?.groupId ?? {};
        const matDone = session?.subjectId ?? {};
        const presentCount = attendance.filter((r) => r.status === "present" || r.status === "late").length;
        return (
            <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-col items-center gap-6 py-20 text-center max-w-md mx-auto"
            >
                <div className="w-20 h-20 rounded-full bg-emerald-100 flex items-center justify-center">
                    <svg className="w-10 h-10 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                </div>
                <div className="space-y-1">
                    <h2 className="text-2xl font-bold text-slate-900">Clase finalizada</h2>
                    <p className="text-slate-500 dark:text-neutro-400 text-sm">
                        {matDone.name ?? grpDone.groupCode ?? "Sesión"} &nbsp;·&nbsp; {session.startTime} – {session.endTime}
                    </p>
                </div>
                <div className="flex gap-6">
                    <div className="text-center">
                        <p className="text-3xl font-bold text-emerald-600">{presentCount}</p>
                        <p className="text-xs text-slate-500 dark:text-neutro-400 mt-0.5">asistencias</p>
                    </div>
                    <div className="text-center">
                        <p className="text-3xl font-bold text-slate-700 dark:text-neutro-200">{attendance.length}</p>
                        <p className="text-xs text-slate-500 dark:text-neutro-400 mt-0.5">registros</p>
                    </div>
                </div>
                <button
                    onClick={() => navigate(-1)}
                    className="px-8 py-2.5 rounded-xl bg-slate-100 text-slate-700 dark:text-neutro-200 font-semibold text-sm hover:bg-slate-200 transition"
                >
                    ← Volver al horario
                </button>
            </motion.div>
        );
    }

    const grupo = session?.groupId ?? {};
    const materia = session?.subjectId ?? {};
    const maestro = session?.teacherId ?? {};

    return (
        <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="space-y-6"
        >
            {/* Header strip */}
            <div className="rounded-2xl bg-gradient-to-r from-esmeralda-600 to-teal-700 p-5 text-white shadow-lg shadow-success/25 flex flex-wrap items-center justify-between gap-4">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-widest text-white/70">Clase en vivo</p>
                    <h2 className="text-2xl font-bold">{materia.name ?? grupo.groupCode ?? "Clase"}</h2>
                    <p className="text-sm text-white/80 mt-0.5">
                        {grupo.groupCode ?? ""} &nbsp;·&nbsp; {session?.classroom ?? ""} &nbsp;·&nbsp; {session?.startTime} – {session?.endTime}
                    </p>
                </div>
                <div className="flex flex-col items-end gap-2 min-w-[160px]">
                    {sessionProgress ? (
                        <>
                            {/* Elapsed / remaining row */}
                            <div className="flex items-center gap-3">
                                <div className="text-center">
                                    <p className="text-lg font-mono font-bold leading-none">{fmtTime(sessionProgress.done)}</p>
                                    <p className="text-[10px] text-white/60 mt-0.5">transcurrido</p>
                                </div>
                                <div className="w-px h-8 bg-white/20" />
                                <div className="text-center">
                                    <p className={`text-lg font-mono font-bold leading-none ${
                                        sessionProgress.over ? "text-rose-300" : sessionProgress.pct > 80 ? "text-amber-300" : "text-white"
                                    }`}>
                                        {sessionProgress.over ? "+" : ""}{fmtTime(sessionProgress.left)}
                                    </p>
                                    <p className="text-[10px] text-white/60 mt-0.5">
                                        {sessionProgress.over ? "excedido" : "restante"}
                                    </p>
                                </div>
                            </div>
                            {/* Progress bar */}
                            <div className="w-full h-1.5 bg-white/20 rounded-full overflow-hidden">
                                <div
                                    className={`h-full rounded-full transition-all duration-1000 ${
                                        sessionProgress.over ? "bg-rose-400" : sessionProgress.pct > 80 ? "bg-amber-400" : "bg-white"
                                    }`}
                                    style={{ width: `${sessionProgress.pct}%` }}
                                />
                            </div>
                        </>
                    ) : (
                        <div className="flex items-center gap-2 bg-white/10 rounded-xl px-3 py-1.5">
                            <span className="text-sm font-mono font-bold">{fmtTime(elapsed)}</span>
                            <span className="text-xs text-white/60">transcurrido</span>
                        </div>
                    )}
                    {/* SSE indicator */}
                    <div className={`flex items-center gap-1.5 text-xs font-semibold ${connected ? "text-emerald-300" : "text-amber-300"}`}>
                        <span className={`w-2 h-2 rounded-full ${connected ? "bg-emerald-400 animate-pulse" : "bg-amber-400"}`} />
                        {connected ? "QR activo" : "Conectando…"}
                    </div>
                </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                {/* QR Code */}
                <div className="tarjeta-suave p-6 flex flex-col items-center gap-4">
                    <p className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-neutro-400">
                        Código QR — se actualiza automáticamente
                    </p>
                    <AnimatePresence mode="wait">
                        {qrToken ? (
                            <motion.div
                                key={qrToken}
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.9 }}
                                transition={{ duration: 0.25 }}
                                className="p-4 bg-white rounded-2xl shadow-lg"
                            >
                                <QRCodeSVG
                                    value={qrToken}
                                    size={240}
                                    level="H"
                                    includeMargin={false}
                                    fgColor="#0f172a"
                                />
                            </motion.div>
                        ) : (
                            <div className="w-[240px] h-[240px] rounded-2xl bg-slate-100 flex items-center justify-center">
                                <div className="loading-spinner" />
                            </div>
                        )}
                    </AnimatePresence>
                    {/* Last scanned */}
                    <AnimatePresence>
                        {lastScanned && (
                            <motion.div
                                key={lastScanned}
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0 }}
                                className="w-full rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-center"
                            >
                                <p className="text-sm font-semibold text-emerald-700">
                                    ✅ {lastScanned} registrado
                                </p>
                            </motion.div>
                        )}
                    </AnimatePresence>
                    {/* Attendance summary */}
                    <div className="w-full mt-2">
                        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-neutro-400 mb-1">
                            <span className="font-semibold">Asistencia</span>
                            <span className="font-bold">{present}/{total}</span>
                        </div>
                        <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                            <motion.div
                                animate={{ width: total ? `${(present / total) * 100}%` : "0%" }}
                                transition={{ duration: 0.4 }}
                                className="h-full bg-gradient-to-r from-esmeralda-500 to-teal-500 rounded-full"
                            />
                        </div>
                    </div>
                </div>

                {/* Lista de asistencia manual */}
                <div className="tarjeta-suave overflow-hidden flex flex-col">
                    {/* Header con contadores */}
                    <div className="px-5 py-4 border-b border-slate-200 dark:border-oscuro-200/60/50">
                        <div className="flex items-center justify-between mb-3">
                            <div>
                                <h3 className="font-semibold text-slate-900">Lista de asistencia</h3>
                                <p className="text-xs text-slate-400 dark:text-neutro-500 mt-0.5">
                                    {present}/{total} con asistencia registrada
                                </p>
                            </div>
                            <div className="flex gap-1.5 text-xs">
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-semibold">
                                    ✓ {listaCompleta.filter(r => r.status === "present").length}
                                </span>
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 font-semibold">
                                    ~ {listaCompleta.filter(r => r.status === "late").length}
                                </span>
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-100 text-red-700 font-semibold">
                                    ✗ {listaCompleta.filter(r => r.status === "absent").length}
                                </span>
                                {listaCompleta.filter(r => !r.status).length > 0 && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 dark:text-neutro-400 font-semibold">
                                        ? {listaCompleta.filter(r => !r.status).length}
                                    </span>
                                )}
                            </div>
                        </div>
                        {/* Acciones masivas */}
                        {listaCompleta.length > 0 && (
                            <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs text-slate-400 dark:text-neutro-500">Marcar todos:</span>
                                <button
                                    onClick={() => handleMarkAll("present")}
                                    className="text-xs px-3 py-1 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-700 font-semibold transition"
                                >
                                    ✓ Presentes
                                </button>
                                <button
                                    onClick={() => handleMarkAll("absent")}
                                    className="text-xs px-3 py-1 rounded-lg bg-red-100 hover:bg-red-200 text-red-600 font-semibold transition"
                                >
                                    ✗ Ausentes
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Tabs de filtro */}
                    {listaCompleta.length > 0 && (
                        <div className="flex gap-0 border-b border-slate-200 dark:border-oscuro-200/60/50 overflow-x-auto">
                            {TAB_FILTROS.map((t) => (
                                <button
                                    key={t.key}
                                    onClick={() => setTabFiltro(t.key)}
                                    className={`flex-shrink-0 px-4 py-2.5 text-xs font-semibold transition border-b-2 ${
                                        tabFiltro === t.key
                                            ? "border-success text-success"
                                            : "border-transparent text-slate-400 dark:text-neutro-500 hover:text-slate-600 dark:text-neutro-300"
                                    }`}
                                >
                                    {t.label}
                                    {t.count > 0 && (
                                        <span className={`ml-1.5 inline-flex items-center justify-center w-4 h-4 rounded-full text-[10px] ${
                                            tabFiltro === t.key ? "bg-success text-success" : "bg-slate-100"
                                        }`}>
                                            {t.count}
                                        </span>
                                    )}
                                </button>
                            ))}
                        </div>
                    )}

                    {/* Lista */}
                    <div className="flex-1 overflow-y-auto max-h-[400px]">
                        {listaCompleta.length === 0 ? (
                            <div className="flex flex-col items-center py-12 text-center gap-2">
                                <span className="text-4xl">📋</span>
                                <p className="text-sm text-slate-500 dark:text-neutro-400">No hay alumnos inscritos en este grupo.</p>
                            </div>
                        ) : listaFiltrada.length === 0 ? (
                            <div className="flex flex-col items-center py-10 text-center gap-2">
                                <span className="text-3xl">🎉</span>
                                <p className="text-sm text-slate-500 dark:text-neutro-400">No hay alumnos en esta categoría.</p>
                            </div>
                        ) : (
                            listaFiltrada.map((r, i) => {
                                const isSaving = savingId === r.studentId;
                                const borderColor = r.status === "present" ? "border-emerald-400"
                                    : r.status === "late" ? "border-amber-400"
                                    : r.status === "absent" ? "border-red-400"
                                    : "border-slate-200 dark:border-oscuro-200/60";
                                const rowBg = r.status === "present" ? "bg-emerald-50/40"
                                    : r.status === "late" ? "bg-amber-50/40"
                                    : r.status === "absent" ? "bg-red-50/30"
                                    : "";
                                return (
                                    <motion.div
                                        key={r.studentId ?? i}
                                        initial={{ opacity: 0, x: 8 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: i * 0.015 }}
                                        className={`flex items-center gap-3 pl-0 pr-4 py-2.5 border-l-4 ${borderColor} ${rowBg} hover:brightness-95 transition`}
                                    >
                                        {/* Avatar */}
                                        <div className={`w-8 h-8 ml-3 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                                            r.status === "present" ? "bg-emerald-100 text-emerald-700"
                                            : r.status === "late" ? "bg-amber-100 text-amber-700"
                                            : r.status === "absent" ? "bg-red-100 text-red-600"
                                            : "bg-slate-200 text-slate-600 dark:text-neutro-300"
                                        }`}>
                                            {r.nombre.charAt(0)}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-semibold text-slate-800 dark:text-neutro-100 truncate">{r.nombre}</p>
                                            {r.matricula && (
                                                <p className="text-xs font-mono text-slate-400 dark:text-neutro-500">{r.matricula}</p>
                                            )}
                                        </div>
                                        {/* Botones P / R / A */}
                                        <div className="flex items-center gap-1 flex-shrink-0">
                                            {isSaving ? (
                                                <span className="text-xs text-slate-400 dark:text-neutro-500 w-24 text-center">guardando…</span>
                                            ) : (
                                                ["present", "late", "absent"].map((s) => {
                                                    const isActive = r.status === s;
                                                    const clr = {
                                                        present: isActive ? "bg-emerald-500 border-emerald-500 text-white shadow-sm shadow-emerald-300/50" : "border-slate-200 dark:border-oscuro-200/60 text-slate-400 dark:text-neutro-500 hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-600",
                                                        late:    isActive ? "bg-amber-500 border-amber-500 text-white shadow-sm shadow-amber-300/50"   : "border-slate-200 dark:border-oscuro-200/60 text-slate-400 dark:text-neutro-500 hover:bg-amber-50 hover:border-amber-300 hover:text-amber-600",
                                                        absent:  isActive ? "bg-red-500 border-red-500 text-white shadow-sm shadow-red-300/50"         : "border-slate-200 dark:border-oscuro-200/60 text-slate-400 dark:text-neutro-500 hover:bg-red-50 hover:border-red-300 hover:text-red-500",
                                                    };
                                                    return (
                                                        <button
                                                            key={s}
                                                            onClick={() => handleManualStatus(r.studentId, r.enrollmentId, s)}
                                                            title={ESTADO_LABEL[s]}
                                                            className={`w-8 h-8 rounded-lg text-xs font-bold flex items-center justify-center transition border ${clr[s]}`}
                                                        >
                                                            {s === "present" ? "P" : s === "late" ? "R" : "A"}
                                                        </button>
                                                    );
                                                })
                                            )}
                                        </div>
                                    </motion.div>
                                );
                            })
                        )}
                    </div>
                </div>
            </div>

            {/* End class */}
            <div className="flex justify-end">
                <button
                    onClick={() => setConfirmEnd(true)}
                    className="px-6 py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold shadow-lg shadow-red-500/20 transition"
                >
                    Finalizar clase
                </button>
            </div>

            {/* Confirm end modal */}
            <AnimatePresence>
                {confirmEnd && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm px-4"
                        onClick={() => setConfirmEnd(false)}
                    >
                        <motion.div
                            initial={{ scale: 0.92, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.92, opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            onClick={(e) => e.stopPropagation()}
                            className="tarjeta-suave w-full max-w-sm p-6 space-y-4"
                        >
                            <div className="text-center">
                                <p className="text-3xl mb-2">🏁</p>
                                <h3 className="text-lg font-bold text-slate-900">¿Finalizar la clase?</h3>
                                <p className="text-sm text-slate-500 dark:text-neutro-400 mt-1">
                                    Se cerrará el QR y la sesión quedará marcada como completada.
                                    {listaCompleta.filter(r => !r.status).length > 0 && (
                                        <span className="block mt-1 text-amber-600 font-semibold">
                                            ⚠️ {listaCompleta.filter(r => !r.status).length} alumno(s) sin marcar.
                                        </span>
                                    )}
                                </p>
                            </div>
                            <div className="flex gap-3">
                                <button
                                    onClick={() => setConfirmEnd(false)}
                                    className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-oscuro-200/60 text-sm font-semibold text-slate-600 dark:text-neutro-300 hover:bg-slate-100 dark:bg-oscuro-300 transition"
                                >
                                    Cancelar
                                </button>
                                <button
                                    onClick={() => { setConfirmEnd(false); handleEndClass(); }}
                                    className="flex-1 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold shadow transition"
                                >
                                    Sí, finalizar
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.section>
    );
};

export default ClaseEnVivo;
