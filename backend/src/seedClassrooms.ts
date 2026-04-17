import 'dotenv/config';
import mongoose from 'mongoose';
import { Classroom } from './models/Classroom';

const CLASSROOM_CATALOG = [
    { code: 'A101', name: 'Aula A-101', type: 'classroom', capacity: 35 },
    { code: 'A102', name: 'Aula A-102', type: 'classroom', capacity: 35 },
    { code: 'B201', name: 'Aula B-201', type: 'classroom', capacity: 30 },
    { code: 'C305', name: 'Aula C-305', type: 'classroom', capacity: 30 },
    { code: 'D101', name: 'Aula D-101', type: 'classroom', capacity: 30 },
    { code: 'LB210', name: 'Laboratorio B-210', type: 'laboratory', capacity: 28 },
    { code: 'LC301', name: 'Laboratorio C-301', type: 'laboratory', capacity: 26 },
    { code: 'LD401', name: 'Laboratorio D-401', type: 'laboratory', capacity: 24 },
    { code: 'LE105', name: 'Laboratorio E-105', type: 'laboratory', capacity: 24 },
    { code: 'LF502', name: 'Laboratorio F-502', type: 'laboratory', capacity: 20 },
] as const;

async function seedClassrooms() {
    await mongoose.connect(process.env.MONGO_URI as string);
    console.log('✅ Conectado a MongoDB');

    await Promise.all(
        CLASSROOM_CATALOG.map((space) =>
            Classroom.updateOne(
                { code: space.code },
                { $set: { ...space, isActive: true } },
                { upsert: true }
            )
        )
    );

    console.log(`✔ Catálogo aplicado: ${CLASSROOM_CATALOG.length} espacios (5 aulas + 5 laboratorios)`);
    await mongoose.disconnect();
}

seedClassrooms().catch((err) => {
    console.error('Error en seed de aulas/labs:', err);
    process.exit(1);
});
