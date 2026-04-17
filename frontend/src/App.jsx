import React from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import Login from "./pages/auth/Login";
import { Toaster } from "./components/ui/toaster";
import Dashboard from "./pages/Dashboard";
import ProtectedRoute from "./components/ProtectedRoute";
import RoleRoute from "./components/RoleRoute";
import Layout from "./components/Layout";
import DashboardLayout from "./components/DashboardLayout";
import NotFound from "./pages/NotFound";
import Materias from "./pages/Materias";
import RegistroAlumnos from "./pages/RegistroAlumnos";
import Horarios from "./pages/Horarios";
import Sesiones from "./pages/Sesiones";
import Maestros from "./pages/Maestros";
import Alumnos from "./pages/Alumnos";
import Grupos from "./pages/Grupos";
import Asistencia from "./pages/Asistencia";
// Estudiante
import MiPerfil from "./pages/estudiante/MiPerfil";
import MisGrupos from "./pages/estudiante/MisGrupos";
import MiHorario from "./pages/estudiante/MiHorario";
import MiAsistencia from "./pages/estudiante/MiAsistencia";
import Inscripciones from "./pages/Inscripciones";
// Maestro
import ClaseEnVivo from "./pages/maestro/ClaseEnVivo";
import MiHorarioMaestro from "./pages/maestro/MiHorarioMaestro";
// Estudiante (nuevo)
import EscanearQR from "./pages/estudiante/EscanearQR";
import "./App.css";

function App() {
  return (
    <Router>
      <ThemeProvider>
        <AuthProvider>
          <Toaster />
          <div className="app-background">
            <Routes>
              {/* ── RUTAS PROTEGIDAS ── */}
              <Route
                path="/"
                element={
                  <ProtectedRoute>
                    <Layout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<Navigate to="/dashboard" replace />} />

                {/* Dashboard – todos los roles */}
                <Route path="dashboard" element={<DashboardLayout />}>
                  <Route index element={<Dashboard />} />
                </Route>

                {/* ── Coordinador ── */}
                <Route
                  path="alumnos"
                  element={<RoleRoute roles={["coordinator"]}><Alumnos /></RoleRoute>}
                />
                <Route
                  path="registro-alumnos"
                  element={<RoleRoute roles={["coordinator"]}><RegistroAlumnos /></RoleRoute>}
                />
                <Route
                  path="maestros"
                  element={<RoleRoute roles={["coordinator"]}><Maestros /></RoleRoute>}
                />
                <Route
                  path="materias"
                  element={<RoleRoute roles={["coordinator"]}><Materias /></RoleRoute>}
                />
                <Route
                  path="horarios"
                  element={<RoleRoute roles={["coordinator"]}><Horarios /></RoleRoute>}
                />
                <Route
                  path="inscripciones"
                  element={<RoleRoute roles={["coordinator"]}><Inscripciones /></RoleRoute>}
                />
                <Route
                  path="sesiones"
                  element={<RoleRoute roles={["coordinator", "teacher"]}><Sesiones /></RoleRoute>}
                />

                {/* ── Coordinador + Maestro ── */}
                <Route
                  path="grupos"
                  element={<RoleRoute roles={["coordinator", "teacher"]}><Grupos /></RoleRoute>}
                />
                <Route
                  path="asistencia"
                  element={<RoleRoute roles={["coordinator", "teacher"]}><Asistencia /></RoleRoute>}
                />

                {/* ── Alumno ── */}
                <Route
                  path="mi-perfil"
                  element={<RoleRoute roles={["student"]}><MiPerfil /></RoleRoute>}
                />
                <Route
                  path="mis-grupos"
                  element={<RoleRoute roles={["student"]}><MisGrupos /></RoleRoute>}
                />
                <Route
                  path="mi-horario"
                  element={<RoleRoute roles={["student"]}><MiHorario /></RoleRoute>}
                />
                <Route
                  path="mi-asistencia"
                  element={<RoleRoute roles={["student"]}><MiAsistencia /></RoleRoute>}
                />
                <Route
                  path="escanear-qr"
                  element={<RoleRoute roles={["student"]}><EscanearQR /></RoleRoute>}
                />

                {/* ── Maestro ── */}
                <Route
                  path="mi-horario-maestro"
                  element={<RoleRoute roles={["teacher"]}><MiHorarioMaestro /></RoleRoute>}
                />
                <Route
                  path="clase-en-vivo/:sessionId"
                  element={<RoleRoute roles={["coordinator", "teacher"]}><ClaseEnVivo /></RoleRoute>}
                />
              </Route>

              {/* ── RUTAS PÚBLICAS ── */}
              <Route path="/login" element={<Login />} />
              <Route path="/404" element={<NotFound />} />
              <Route path="*" element={<Navigate to="/404" replace />} />
            </Routes>
          </div>
        </AuthProvider>
      </ThemeProvider>
    </Router>
  );
}

export default App;
