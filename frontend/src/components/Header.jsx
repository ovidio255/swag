import React from "react";
import { motion } from "framer-motion";
import { useTheme } from "../hooks/useTheme";
import { useAuth } from "../hooks/useAuth";
const ROL_LABEL = { coordinator: "Coordinador", teacher: "Maestro", student: "Alumno" };

const Header = ({ onMenuClick }) => {
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();
  const isDark = theme === "dark";

  return (
    <header className="app-header px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
      {/* Left: hamburger (mobile) + branding */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="lg:hidden p-2 rounded-lg hover:bg-white/20 transition"
          aria-label="Abrir menú"
        >
          <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <div className="flex items-center gap-2.5">
          <div>
            {user && (
              <p className="text-[10px] font-semibold uppercase tracking-widest text-white/70 hidden sm:block leading-none">
                {ROL_LABEL[user.role] ?? "Sistema"}
              </p>
            )}
            <h1 className="text-sm font-bold text-white leading-tight">
              SWAG · Sistema Académico
            </h1>
          </div>
        </div>
      </div>

      {/* Right: user info + theme toggle */}
      <div className="flex items-center gap-3">
        {user && (
          <div className="hidden md:flex items-center gap-2">
            <span className="text-sm font-semibold text-white">
              {user.firstName} {user.lastName}
            </span>
            {(user.studentNumber || user.employeeNumber) && (
              <span className="text-xs font-mono px-2 py-0.5 rounded-lg bg-white/20 text-white">
                #{user.studentNumber ?? user.employeeNumber}
              </span>
            )}
            <span className="text-xs font-bold px-2 py-0.5 rounded-lg bg-white/25 text-white">
              {ROL_LABEL[user.role]}
            </span>
          </div>
        )}
        <motion.button
          type="button"
          onClick={toggleTheme}
          aria-pressed={isDark}
          aria-label={isDark ? "Modo claro" : "Modo oscuro"}
          whileTap={{ scale: 0.9 }}
          className="theme-toggle !text-white hover:!bg-white/20"
        >
          {isDark ? (
            <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m8.66-12h-1M4.34 12h-1m15.07-6.07-.71.71M6.34 17.66l-.71.71m12.73 0-.71-.71M6.34 6.34l-.71-.71M12 8a4 4 0 100 8 4 4 0 000-8z" />
            </svg>
          ) : (
            <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
            </svg>
          )}
        </motion.button>
      </div>
    </header>
  );
};

export default Header;
