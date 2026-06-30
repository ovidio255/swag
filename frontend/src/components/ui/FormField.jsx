import { FIELD_CLASSES, LABEL_CLASSES } from "./formConstants";

export const FormField = ({ label, id, ...props }) => (
    <div className="space-y-1">
        <label htmlFor={id} className={LABEL_CLASSES}>{label}</label>
        <input id={id} {...props} className={FIELD_CLASSES} />
    </div>
);

export const FormSelect = ({ label, id, children, ...props }) => (
    <div className="space-y-1">
        <label htmlFor={id} className={LABEL_CLASSES}>{label}</label>
        <select id={id} {...props} className={FIELD_CLASSES}>
            {children}
        </select>
    </div>
);

export const FormError = ({ message }) =>
    message ? <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{message}</p> : null;

export const FormActions = ({ onCancel, saving, saveLabel = "Guardar", savingLabel = "Guardando\u2026" }) => (
    <div className="flex gap-3 pt-2">
        <button type="button" onClick={onCancel} className="flex-1 rounded-xl border border-slate-200 dark:border-oscuro-200/60 py-2.5 text-sm font-semibold text-slate-600 dark:text-neutro-300 hover:bg-slate-100 dark:bg-oscuro-300 transition">
            Cancelar
        </button>
        <button type="submit" disabled={saving} className="flex-1 rounded-xl bg-gradient-to-r from-primario-500 to-esmeralda-600 py-2.5 text-sm font-bold text-white hover:opacity-90 disabled:opacity-60 transition">
            {saving ? savingLabel : saveLabel}
        </button>
    </div>
);

export default FormField;
