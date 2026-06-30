const SearchInput = ({ value, onChange, placeholder = "Buscar\u2026", className = "" }) => (
    <div className={`relative ${className}`}>
        <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-neutro-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z" />
        </svg>
        <input
            type="search"
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            className="w-full rounded-xl border border-slate-200 dark:border-oscuro-200/60 bg-white dark:bg-oscuro-200 py-2.5 pl-10 pr-4 text-sm text-slate-900 dark:text-neutro-100 outline-none transition focus:border-primario-500 focus:ring-2 focus:ring-primario-500/20 shadow-sm"
        />
    </div>
);

export default SearchInput;
