import { motion, AnimatePresence } from "framer-motion";

const Modal = ({ title, onClose, children, maxWidth = "max-w-md" }) => (
    <AnimatePresence>
        <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
        >
            <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={onClose} />
            <motion.div
                className={`relative w-full ${maxWidth} rounded-2xl bg-white dark:bg-oscuro-100 shadow-2xl border border-slate-200 dark:border-oscuro-200/60`}
                initial={{ scale: 0.9, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.9, opacity: 0, y: 20 }}
                transition={{ type: "spring", stiffness: 280, damping: 24 }}
            >
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-oscuro-200/60/50 px-6 py-4">
                    <h3 className="text-base font-bold text-slate-900 dark:text-neutro-100">{title}</h3>
                    <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 dark:text-neutro-500 hover:bg-slate-100 transition">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>
                <div className="p-6 max-h-[70vh] overflow-y-auto">{children}</div>
            </motion.div>
        </motion.div>
    </AnimatePresence>
);

export default Modal;
