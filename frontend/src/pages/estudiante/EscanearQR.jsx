import React, { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Html5Qrcode } from "html5-qrcode";
import { scanQRCode } from "../../services/attendanceService";

const STATUS = {
    idle: "idle",
    scanning: "scanning",
    success: "success",
    error: "error",
};

const EscanearQR = () => {
    const [status, setStatus] = useState(STATUS.idle);
    const [message, setMessage] = useState("");
    const [cameraStarted, setCameraStarted] = useState(false);
    const scannerRef = useRef(null);
    const isScanningRef = useRef(false); // prevent double-scan

    const startScanner = async () => {
        if (cameraStarted) return;
        setStatus(STATUS.scanning);
        setMessage("");

        try {
            const scanner = new Html5Qrcode("qr-reader");
            scannerRef.current = scanner;

            await scanner.start(
                { facingMode: "environment" },
                { fps: 10, qrbox: { width: 260, height: 260 } },
                async (decodedText) => {
                    if (isScanningRef.current) return;
                    isScanningRef.current = true;

                    try {
                        await scanner.stop();
                        setCameraStarted(false);
                    } catch { /* ignore stop errors */ }

                    try {
                        const result = await scanQRCode(decodedText);
                        setMessage(result.message ?? "¡Asistencia registrada!");
                        setStatus(STATUS.success);
                    } catch (err) {
                        const msg =
                            err?.response?.data?.message ??
                            err?.message ??
                            "Error al registrar asistencia";
                        setMessage(msg);
                        setStatus(STATUS.error);
                    } finally {
                        isScanningRef.current = false;
                    }
                },
                () => { /* ignore qr decode errors (just no QR in frame) */ }
            );
            setCameraStarted(true);
        } catch (err) {
            setMessage("No se pudo acceder a la cámara. Verifica los permisos.");
            setStatus(STATUS.error);
        }
    };

    const reset = async () => {
        if (scannerRef.current && cameraStarted) {
            try { await scannerRef.current.stop(); } catch { /* ignore */ }
            setCameraStarted(false);
        }
        isScanningRef.current = false;
        setStatus(STATUS.idle);
        setMessage("");
    };

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            if (scannerRef.current && cameraStarted) {
                scannerRef.current.stop().catch(() => {});
            }
        };
    }, [cameraStarted]);

    return (
        <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="flex flex-col items-center gap-6 py-6"
        >
            {/* Header */}
            <div className="text-center space-y-1">
                <h2 className="text-2xl font-bold text-slate-900">
                    Escanear QR de Asistencia
                </h2>
                <p className="text-sm text-slate-500 dark:text-neutro-400">
                    Apunta la cámara al código QR que muestra tu maestro
                </p>
            </div>

            {/* Scanner viewport */}
            <div className="relative w-full max-w-sm">
                {/* The html5-qrcode library renders into this div */}
                <div
                    id="qr-reader"
                    className={`w-full rounded-2xl overflow-hidden shadow-xl border-2 transition-colors ${
                        status === STATUS.scanning
                            ? "border-primary"
                            : "border-slate-200 dark:border-oscuro-200/60"
                    }`}
                />

                {/* Overlay corners when scanning */}
                {status === STATUS.scanning && (
                    <>
                        <div className="pointer-events-none absolute inset-0 rounded-2xl" style={{ boxShadow: "inset 0 0 0 3px rgba(99,102,241,0.4)" }} />
                        <div className="absolute top-4 left-4 w-8 h-8 border-t-4 border-l-4 border-primary rounded-tl-lg" />
                        <div className="absolute top-4 right-4 w-8 h-8 border-t-4 border-r-4 border-primary rounded-tr-lg" />
                        <div className="absolute bottom-4 left-4 w-8 h-8 border-b-4 border-l-4 border-primary rounded-bl-lg" />
                        <div className="absolute bottom-4 right-4 w-8 h-8 border-b-4 border-r-4 border-primary rounded-br-lg" />
                    </>
                )}

                {/* Idle placeholder */}
                {status === STATUS.idle && (
                    <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-100 dark:bg-oscuro-300 h-72">
                        <span className="text-6xl">📷</span>
                        <p className="text-sm text-slate-400 dark:text-neutro-500 font-medium">
                            Cámara inactiva
                        </p>
                    </div>
                )}
            </div>

            {/* Result feedback */}
            <AnimatePresence>
                {status === STATUS.success && (
                    <motion.div
                        key="success"
                        initial={{ opacity: 0, scale: 0.85 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0 }}
                        className="w-full max-w-sm rounded-2xl bg-emerald-50 border border-emerald-200 p-5 text-center space-y-1"
                    >
                        <p className="text-3xl">✅</p>
                        <p className="font-bold text-emerald-700 text-lg">{message}</p>
                    </motion.div>
                )}
                {status === STATUS.error && (
                    <motion.div
                        key="error"
                        initial={{ opacity: 0, scale: 0.85 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0 }}
                        className="w-full max-w-sm rounded-2xl bg-red-50 border border-red-200 p-5 text-center space-y-1"
                    >
                        <p className="text-3xl">❌</p>
                        <p className="font-bold text-red-700 text-lg">{message}</p>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Action button */}
            {status === STATUS.idle && (
                <motion.button
                    whileTap={{ scale: 0.97 }}
                    onClick={startScanner}
                    className="px-8 py-3 rounded-xl bg-gradient-to-r from-primario-500 to-esmeralda-600 text-white font-semibold shadow-lg shadow-primario-500/25 hover:shadow-primario-500/25 transition"
                >
                    Activar cámara y escanear
                </motion.button>
            )}

            {(status === STATUS.success || status === STATUS.error) && (
                <motion.button
                    whileTap={{ scale: 0.97 }}
                    onClick={reset}
                    className="px-8 py-3 rounded-xl bg-slate-700 text-white font-semibold hover:bg-slate-800 transition"
                >
                    Escanear de nuevo
                </motion.button>
            )}

            {/* Hint */}
            <p className="text-xs text-slate-400 dark:text-neutro-500 text-center max-w-xs">
                El código QR cambia con cada escaneo. Si ya fue usado, el sistema te lo indicará.
            </p>
        </motion.section>
    );
};

export default EscanearQR;
