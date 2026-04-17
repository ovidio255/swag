import React, { useMemo, useState, useEffect } from "react";
import { Formik, Form, Field, ErrorMessage } from "formik";
import * as Yup from "yup";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { createSubject, getSubjects, deleteSubject } from "../services/subjectsService";
import { getCareers } from "../services/careersService";

const ContenedorAnimado = motion.section;
const TarjetaAnimada = motion.article;

const esquemaValidacion = Yup.object({
  name: Yup.string()
    .trim()
    .max(100, "El nombre no debe superar 100 caracteres")
    .required("El nombre es obligatorio"),
  code: Yup.string()
    .trim()
    .max(20, "El código no debe superar 20 caracteres")
    .required("El código es obligatorio"),
  careerId: Yup.string().trim().required("La carrera es obligatoria"),
  term: Yup.number()
    .min(1, "El cuatrimestre mínimo es 1")
    .max(12, "El cuatrimestre máximo es 12")
    .required("El cuatrimestre es obligatorio"),
});

const Materias = () => {
  const clienteQuery = useQueryClient();
  const [terminoBusqueda, establecerTerminoBusqueda] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(null); // id of materia pending delete

  const { data: carreras = [] } = useQuery({
    queryKey: ["carreras"],
    queryFn: getCareers,
    staleTime: 1000 * 60 * 5,
  });

  const {
    data: materias = [],
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["materias"],
    queryFn: getSubjects,
    staleTime: 1000 * 60,
  });

  const accionCrearMateria = useMutation({
    mutationFn: async (valores) => {
      return createSubject(valores);
    },
    onSuccess: () => {
      clienteQuery.invalidateQueries({ queryKey: ["materias"] });
    },
  });

  const accionEliminarMateria = useMutation({
    mutationFn: (id) => deleteSubject(id),
    onSuccess: () => {
      clienteQuery.invalidateQueries({ queryKey: ["materias"] });
      setConfirmDelete(null);
    },
  });

  const materiasFiltradas = useMemo(() => {
    const lista = Array.isArray(materias) ? materias : [];
    if (!terminoBusqueda.trim()) {
      return lista;
    }
    const termino = terminoBusqueda.trim().toLowerCase();
    return lista.filter((materia) =>
      [materia.name, materia.code, materia.careerId?.name]
        .filter(Boolean)
        .some((valor) => valor.toLowerCase().includes(termino))
    );
  }, [materias, terminoBusqueda]);

  return (
    <ContenedorAnimado
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: "easeOut" }}
      className="space-y-10"
    >
      <motion.header
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
  className="flex flex-col gap-4"
      >
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="titulo-seccion">Gestión de materias</h2>
            <p className="descripcion-suave mt-2 max-w-2xl">
              Registra nuevas materias y visualiza el catálogo actualizado desde la base de datos institucional.
            </p>
          </div>
        </div>
      </motion.header>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,360px)_1fr]">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          className="tarjeta-suave p-6 shadow-slate-200/80 xl:sticky xl:top-24 xl:h-fit"
        >
          <h3 className="text-lg font-semibold text-slate-900 dark:text-neutro-100">Registrar nueva materia</h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-neutro-400">
            Completa los campos y guarda para añadirla al catálogo.
          </p>

          <Formik
            initialValues={{
              name: "",
              code: "",
              careerId: "",
              term: "",
            }}
            validationSchema={esquemaValidacion}
            onSubmit={async (valores, helpers) => {
              helpers.setStatus(undefined);
              try {
                await accionCrearMateria.mutateAsync({
                  ...valores,
                  term: Number(valores.term),
                });
                helpers.resetForm();
                helpers.setStatus({ exito: "Materia registrada correctamente." });
              } catch (errorCapturado) {
                console.error("No se pudo crear la materia", errorCapturado);
                helpers.setStatus({
                  fallo:
                    "No fue posible registrar la materia. Verifica la información e inténtalo nuevamente.",
                });
              }
            }}
          >
            {({ isSubmitting, status }) => (
              <Form className="mt-6 space-y-5">
                <div className="campo-formulario">
                  <label className="etiqueta-formulario" htmlFor="name">
                    Nombre de la materia
                  </label>
                  <Field
                    id="name"
                    name="name"
                    type="text"
                    className="input-formulario"
                    placeholder="Ej. Programación Web"
                  />
                  <ErrorMessage name="name" component="p" className="mensaje-error" />
                </div>

                <div className="campo-formulario">
                  <label className="etiqueta-formulario" htmlFor="code">
                    Código de la materia
                  </label>
                  <Field
                    id="code"
                    name="code"
                    type="text"
                    className="input-formulario"
                    placeholder="Ej. PRW301"
                  />
                  <ErrorMessage name="code" component="p" className="mensaje-error" />
                </div>

                <div className="campo-formulario">
                  <label className="etiqueta-formulario" htmlFor="careerId">
                    Carrera
                  </label>
                  <Field as="select" id="careerId" name="careerId" className="input-formulario">
                    <option value="">Seleccionar carrera...</option>
                    {carreras.map((c) => (
                      <option key={c._id} value={c._id}>{c.name}</option>
                    ))}
                  </Field>
                  <ErrorMessage name="careerId" component="p" className="mensaje-error" />
                </div>

                <div className="campo-formulario">
                  <label className="etiqueta-formulario" htmlFor="term">
                    Cuatrimestre
                  </label>
                  <Field
                    id="term"
                    name="term"
                    type="number"
                    min="1"
                    max="12"
                    className="input-formulario"
                    placeholder="1–12"
                  />
                  <ErrorMessage name="term" component="p" className="mensaje-error" />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="boton-principal w-full"
                    disabled={isSubmitting || accionCrearMateria.isPending}
                  >
                    {accionCrearMateria.isPending ? "Guardando..." : "Guardar materia"}
                  </button>
                </div>

                {status?.fallo && (
                  <p className="mensaje-estado mensaje-fallo">{status.fallo}</p>
                )}
                {status?.exito && (
                  <p className="mensaje-estado mensaje-exito">{status.exito}</p>
                )}
              </Form>
            )}
          </Formik>
        </motion.div>

        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: "easeOut", delay: 0.08 }}
          className="tarjeta-suave overflow-hidden"
        >
          <div className="border-b border-slate-200 dark:border-white/5 bg-white/90 dark:bg-transparent px-6 py-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-neutro-100">Catálogo de materias</h3>
                <p className="text-sm text-slate-500 dark:text-neutro-400">
                  Consulta todas las materias disponibles en el sistema.
                </p>
              </div>
              <div className="relative w-full sm:w-64">
                <input
                  type="search"
                  value={terminoBusqueda}
                  onChange={(evento) => establecerTerminoBusqueda(evento.target.value)}
                  placeholder="Buscar materias..."
                  className="w-full rounded-xl border border-slate-200 dark:border-oscuro-200/60 bg-white dark:bg-oscuro-200 px-4 py-2.5 pr-10 text-sm font-medium text-slate-600 dark:text-neutro-100 shadow-sm transition focus:border-primario-500 focus:outline-none focus:ring-2 focus:ring-primario-500/30"
                />
                <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-slate-400 dark:text-neutro-500">
                  🔍
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-6 px-6 py-6">
            {isLoading && <p className="text-sm text-slate-500 dark:text-neutro-400">Cargando materias...</p>}

            {isError && (
              <p className="mensaje-estado mensaje-fallo">
                Ocurrió un error al obtener las materias: {error?.message || "Error desconocido"}
              </p>
            )}

            {!isLoading && !isError && materiasFiltradas.length === 0 && (
              <p className="text-sm font-medium text-slate-400 dark:text-neutro-500">No hay materias registradas.</p>
            )}

            <motion.div
              layout
              className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
            >
              {materiasFiltradas.map((materia, indice) => (
                <TarjetaAnimada
                  key={materia._id || materia.id || indice}
                  layout
                  whileHover={{ y: -4 }}
                  className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white/90 dark:bg-white/5 p-5 shadow-md shadow-slate-200/60 dark:shadow-none transition hover:shadow-lg"
                >
                  <div className="flex items-start justify-between">
                    <span className="rounded-lg bg-slate-100 dark:bg-oscuro-300 px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-neutro-400">
                      {materia.code}
                    </span>
                    <span className={`rounded-lg px-3 py-1 text-xs font-semibold ${materia.isActive ? "bg-success/10 text-success" : "bg-red-100 text-red-500"}`}>
                      {materia.isActive ? "Activa" : "Inactiva"}
                    </span>
                  </div>
                  <h4 className="mt-3 text-base font-semibold text-slate-900 dark:text-neutro-100">
                    {materia.name}
                  </h4>
                  <p className="mt-1 text-sm text-slate-500 dark:text-neutro-400 line-clamp-1">
                    {materia.careerId?.name ?? materia.careerId}
                  </p>
                  <div className="mt-3 flex items-center gap-3 text-xs text-slate-400 dark:text-neutro-500">
                    <span>Cuatrimestre {materia.term}</span>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-white/5">
                    {confirmDelete === materia._id ? (
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-500 dark:text-neutro-400 flex-1">¿Eliminar?</span>
                        <button
                          onClick={() => accionEliminarMateria.mutate(materia._id)}
                          disabled={accionEliminarMateria.isPending}
                          className="rounded-lg bg-red-500 hover:bg-red-600 text-white text-xs font-bold px-3 py-1.5 transition disabled:opacity-50"
                        >
                          {accionEliminarMateria.isPending ? "..." : "Confirmar"}
                        </button>
                        <button
                          onClick={() => setConfirmDelete(null)}
                          className="rounded-lg border border-slate-200 dark:border-white/10 text-xs font-bold px-3 py-1.5 text-slate-600 dark:text-neutro-300 hover:bg-slate-50 dark:hover:bg-oscuro-300 transition"
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setConfirmDelete(materia._id)}
                        className="text-xs font-semibold text-red-500 hover:text-red-600 dark:text-red-400 dark:hover:text-red-300 transition"
                      >
                        Eliminar materia
                      </button>
                    )}
                  </div>
                </TarjetaAnimada>
              ))}
            </motion.div>
          </div>
        </motion.section>
      </div>
    </ContenedorAnimado>
  );
};

export default Materias;