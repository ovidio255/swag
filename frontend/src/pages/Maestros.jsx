import React, { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import * as teachersService from "../services/teachersService";
import { getCareers } from "../services/careersService";
import { Modal, FormField, FormSelect, FormError, FormActions, SearchInput, EmptyState, LoadingSpinner } from "../components/ui";

const EMPTY_FORM = {
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    employeeNumber: "",
    careerId: "",
};

const Maestros = () => {
    const [maestros, setMaestros] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [busqueda, setBusqueda] = useState("");
    const [modal, setModal] = useState(null);
    const [selected, setSelected] = useState(null);
    const [form, setForm] = useState(EMPTY_FORM);
    const [saving, setSaving] = useState(false);
    const [formError, setFormError] = useState("");
    const [carreras, setCarreras] = useState([]);

    const cargarMaestros = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const data = await teachersService.getTeachers({ search: busqueda || undefined });
            setMaestros(Array.isArray(data) ? data : (data.data ?? data.teachers ?? []));
        } catch {
            setError("No se pudieron cargar los maestros.");
        } finally {
            setLoading(false);
        }
    }, [busqueda]);

    useEffect(() => {
        const t = setTimeout(cargarMaestros, 350);
        return () => clearTimeout(t);
    }, [cargarMaestros]);

    const abrirCrear = () => {
        setForm(EMPTY_FORM);
        setFormError("");
        setModal("create");
        getCareers().then(setCarreras).catch(() => {});
    };

    const abrirEditar = (m) => {
        setSelected(m);
        setForm({ firstName: m.firstName, lastName: m.lastName, email: m.userId?.email ?? m.email ?? "", password: "", employeeNumber: m.employeeNumber, careerId: m.careerId?._id ?? m.careerId ?? "" });
        setFormError("");
        setModal("edit");
        getCareers().then(setCarreras).catch(() => {});
    };

    const cerrarModal = () => { setModal(null); setSelected(null); };

    const handleChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

    const handleGuardar = async (e) => {
        e.preventDefault();
        setFormError("");
        setSaving(true);
        try {
            if (modal === "create") {
                await teachersService.createTeacher(form);
            } else {
                const payload = { firstName: form.firstName, lastName: form.lastName, careerId: form.careerId };
                await teachersService.updateTeacher(selected._id, payload);
            }
            cerrarModal();
            cargarMaestros();
        } catch (err) {
            setFormError(err?.response?.data?.message ?? "Error al guardar.");
        } finally {
            setSaving(false);
        }
    };

    const handleEliminar = async (m) => {
        if (!window.confirm(`¿Desactivar a ${m.firstName} ${m.lastName}?`)) return;
        try {
            await teachersService.deleteTeacher(m._id);
            cargarMaestros();
        } catch {
            alert("No se pudo desactivar el maestro.");
        }
    };

    const maestrosFiltrados = maestros.filter(
        (m) =>
            !busqueda ||
            `${m.firstName} ${m.lastName}`.toLowerCase().includes(busqueda.toLowerCase()) ||
            m.careerId?.name?.toLowerCase().includes(busqueda.toLowerCase()) ||
            m.employeeNumber?.toLowerCase().includes(busqueda.toLowerCase())
    );

    return (
        <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="space-y-6"
        >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-neutro-100">Maestros</h2>
                    <p className="text-sm text-slate-500 dark:text-neutro-400 mt-0.5">Gestiona el personal docente</p>
                </div>
                <motion.button
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={abrirCrear}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primario-500 to-esmeralda-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-primario-500/25 hover:opacity-90 transition"
                >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                    </svg>
                    Nuevo maestro
                </motion.button>
            </div>

            <SearchInput value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar por nombre, especialidad o #empleado…" />

            {loading ? (
                <LoadingSpinner />
            ) : error ? (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">{error}</div>
            ) : maestrosFiltrados.length === 0 ? (
                <EmptyState emoji="👨‍🏫" title="Sin maestros" subtitle={busqueda ? "Ningún resultado para tu búsqueda" : "Agrega el primer maestro con el botón de arriba"} />
            ) : (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {maestrosFiltrados.map((m, i) => (
                        <motion.article
                            key={m._id}
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.04 }}
                            className="tarjeta-suave group flex flex-col gap-4 p-5 hover:shadow-lg transition"
                        >
                            <div className="flex items-start gap-3">
                                <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 text-white font-bold text-sm shadow-md">
                                    {m.firstName?.[0]}{m.lastName?.[0]}
                                </div>
                                <div className="min-w-0 flex-1">
                                    <p className="font-semibold text-slate-900 dark:text-neutro-100 truncate">{m.firstName} {m.lastName}</p>
                                    <p className="text-xs text-slate-500 dark:text-neutro-400 truncate">{m.careerId?.name || "Sin carrera"}</p>
                                </div>
                                <span className={`flex-shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${m.isActive !== false ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-600"}`}>
                                    {m.isActive !== false ? "Activo" : "Inactivo"}
                                </span>
                            </div>

                            <div className="flex flex-wrap gap-2 text-xs">
                                <span className="rounded-lg bg-slate-100 dark:bg-oscuro-300 px-2.5 py-1 font-mono text-slate-600 dark:text-neutro-300">
                                    #{m.employeeNumber}
                                </span>
                                {m.userId?.email && (
                                    <span className="rounded-lg bg-slate-100 dark:bg-oscuro-300 px-2.5 py-1 text-slate-500 dark:text-neutro-400 truncate">
                                        {m.userId.email}
                                    </span>
                                )}
                            </div>

                            <div className="flex gap-2 pt-1 border-t border-slate-200 dark:border-oscuro-200/60/50">
                                <button
                                    onClick={() => abrirEditar(m)}
                                    className="flex-1 rounded-lg py-1.5 text-xs font-semibold text-primario-500 dark:text-esmeralda-500 hover:bg-primario-500/20 transition"
                                >
                                    Editar
                                </button>
                                <button
                                    onClick={() => handleEliminar(m)}
                                    className="flex-1 rounded-lg py-1.5 text-xs font-semibold text-red-500 hover:bg-red-50 transition"
                                >
                                    Desactivar
                                </button>
                            </div>
                        </motion.article>
                    ))}
                </div>
            )}

            {modal && (
                <Modal title={modal === "create" ? "Nuevo maestro" : "Editar maestro"} onClose={cerrarModal}>
                    <form onSubmit={handleGuardar} className="space-y-4">
                        <div className="grid grid-cols-2 gap-3">
                            <FormField label="Nombre" id="f-nombre" name="firstName" value={form.firstName} onChange={handleChange} required />
                            <FormField label="Apellido" id="f-apellido" name="lastName" value={form.lastName} onChange={handleChange} required />
                        </div>
                        {modal === "create" && (
                            <>
                                <FormField label="Correo electrónico" id="f-email" name="email" type="email" value={form.email} onChange={handleChange} required />
                                <FormField label="Contraseña" id="f-pass" name="password" type="password" value={form.password} onChange={handleChange} required />
                                <FormField label="Número de empleado" id="f-emp" name="employeeNumber" value={form.employeeNumber} onChange={handleChange} required />
                            </>
                        )}
                        <FormSelect label="Carrera" id="f-carrera" name="careerId" required value={form.careerId} onChange={handleChange}>
                            <option value="">Seleccionar carrera...</option>
                            {carreras.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
                        </FormSelect>
                        <FormError message={formError} />
                        <FormActions onCancel={cerrarModal} saving={saving} />
                    </form>
                </Modal>
            )}
        </motion.section>
    );
};

export default Maestros;
