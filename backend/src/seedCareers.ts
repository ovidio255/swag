import 'dotenv/config';
import mongoose from 'mongoose';
import { Career } from './models/Career';

const CAREERS = [
    { name: 'Ingeniería en Sistemas Computacionales', shortCode: 'ISC', description: 'Desarrollo de software y sistemas', isActive: true },
    { name: 'Ingeniería en Mecatrónica', shortCode: 'IMEC', description: 'Mecánica, electrónica y programación', isActive: true },
    { name: 'Ingeniería Industrial', shortCode: 'IND', description: 'Optimización de procesos industriales', isActive: true },
    { name: 'Administración de Empresas', shortCode: 'ADM', description: 'Gestión y administración empresarial', isActive: true },
    { name: 'Contaduría Pública', shortCode: 'CP', description: 'Contabilidad y finanzas', isActive: true },
    { name: 'Gastronomía', shortCode: 'GAST', description: 'Arte culinario y gestión gastronómica', isActive: true },
];

async function seedCareers() {
    await mongoose.connect(process.env.MONGO_URI as string);
    console.log('✅  Conectado a MongoDB');

    for (const c of CAREERS) {
        const result = await Career.updateOne(
            { shortCode: c.shortCode },
            { $set: c },
            { upsert: true }
        );
        const action = result.upsertedCount ? 'creada' : 'ya existía';
        console.log(`  ${c.shortCode} — ${action}`);
    }

    console.log(`✔  ${CAREERS.length} carreras verificadas`);
    await mongoose.disconnect();
}

seedCareers().catch((err) => { console.error(err); process.exit(1); });
