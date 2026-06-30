const EmptyState = ({ emoji = "📂", title, subtitle }) => (
    <div className="flex flex-col items-center justify-center py-16 text-center">
        <div className="mb-3 text-5xl">{emoji}</div>
        <p className="font-semibold text-slate-700 dark:text-neutro-200">{title}</p>
        {subtitle && <p className="text-sm text-slate-500 dark:text-neutro-400 mt-1">{subtitle}</p>}
    </div>
);

export default EmptyState;
