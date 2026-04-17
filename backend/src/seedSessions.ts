/**
 * Seed Sessions — npm run seed:sessions
 *
 * Genera sesiones automáticas para la semana actual y la siguiente
 * basándose en los horarios (Schedule) existentes en la base de datos.
 *
 * Safe to re-run: no crea duplicados gracias al check de existencia.
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import { generateWeekSessions } from './api/sessions/service';

const MONGO_URI = process.env.MONGO_URI ?? 'mongodb://localhost:27017/swag';

const run = async () => {
    console.log('🔗 Conectando a MongoDB…');
    await mongoose.connect(MONGO_URI);
    console.log('✅ Conectado.\n');

    // Generar semana actual
    console.log('📅 Generando sesiones de la semana actual…');
    const current = await generateWeekSessions(0);
    console.log(`   → ${current.totalCreated} creadas, ${current.totalSkipped} omitidas (${current.schedulesProcessed} horarios procesados)`);

    // Generar semana siguiente
    console.log('\n📅 Generando sesiones de la próxima semana…');
    const next = await generateWeekSessions(1);
    console.log(`   → ${next.totalCreated} creadas, ${next.totalSkipped} omitidas (${next.schedulesProcessed} horarios procesados)`);

    // Generar 2 semanas atrás para tener historial
    console.log('\n📅 Generando sesiones de la semana pasada (historial)…');
    const prev = await generateWeekSessions(-1);
    console.log(`   → ${prev.totalCreated} creadas, ${prev.totalSkipped} omitidas`);

    console.log('\n✅ Seed de sesiones completado.');
    console.log(`   Total creadas: ${current.totalCreated + next.totalCreated + prev.totalCreated}`);
    console.log(`   Total omitidas: ${current.totalSkipped + next.totalSkipped + prev.totalSkipped}`);

    await mongoose.disconnect();
    process.exit(0);
};

run().catch((err) => {
    console.error('❌ Error:', err);
    process.exit(1);
});
