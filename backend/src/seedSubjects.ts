/**
 * seedSubjects.ts — Upsert de materias para todas las carreras.
 * Ejecutar: npm run seed:subjects
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import { Career } from './models/Career';
import { Subject } from './models/Subject';

async function seedSubjects() {
    await mongoose.connect(process.env.MONGO_URI as string);
    console.log('✅  Conectado a MongoDB\n');

    const isc  = await Career.findOne({ shortCode: 'ISC' });
    const imec = await Career.findOne({ shortCode: 'IMEC' });
    const ind  = await Career.findOne({ shortCode: 'IND' });
    const adm  = await Career.findOne({ shortCode: 'ADM' });
    const cp   = await Career.findOne({ shortCode: 'CP' });
    const gast = await Career.findOne({ shortCode: 'GAST' });

    const missing = [
        !isc  && 'ISC',
        !imec && 'IMEC',
        !ind  && 'IND',
        !adm  && 'ADM',
        !cp   && 'CP',
        !gast && 'GAST',
    ].filter(Boolean);

    if (missing.length) {
        console.error(`❌  Carreras no encontradas: ${missing.join(', ')}. Ejecuta: npm run seed:careers`);
        process.exit(1);
    }

    const SUBJECTS = [
        // ── ISC ──────────────────────────────────────────────────────────────
        { code: 'ISC-MAT101', name: 'Cálculo Diferencial',                  careerId: isc!._id,  term: 1, credits: 6 },
        { code: 'ISC-PRG101', name: 'Fundamentos de Programación',          careerId: isc!._id,  term: 1, credits: 6 },
        { code: 'ISC-ALG101', name: 'Álgebra Lineal',                       careerId: isc!._id,  term: 1, credits: 5 },
        { code: 'ISC-FIS101', name: 'Física',                               careerId: isc!._id,  term: 2, credits: 5 },
        { code: 'ISC-MAT201', name: 'Cálculo Integral',                     careerId: isc!._id,  term: 2, credits: 6 },
        { code: 'ISC-PRG201', name: 'Programación Orientada a Objetos',     careerId: isc!._id,  term: 3, credits: 6 },
        { code: 'ISC-EDD201', name: 'Estructuras de Datos',                 careerId: isc!._id,  term: 3, credits: 5 },
        { code: 'ISC-ARQ301', name: 'Arquitectura de Computadoras',         careerId: isc!._id,  term: 4, credits: 5 },
        { code: 'ISC-SIS301', name: 'Sistemas Operativos',                  careerId: isc!._id,  term: 4, credits: 5 },
        { code: 'ISC-BD301',  name: 'Bases de Datos',                       careerId: isc!._id,  term: 5, credits: 5 },
        { code: 'ISC-RED401', name: 'Redes de Computadoras',                careerId: isc!._id,  term: 6, credits: 4 },
        { code: 'ISC-ING401', name: 'Ingeniería de Software',               careerId: isc!._id,  term: 6, credits: 5 },
        { code: 'ISC-WEB501', name: 'Desarrollo Web',                       careerId: isc!._id,  term: 7, credits: 5 },
        { code: 'ISC-MOV501', name: 'Programación Móvil',                   careerId: isc!._id,  term: 7, credits: 5 },
        { code: 'ISC-IA601',  name: 'Inteligencia Artificial',              careerId: isc!._id,  term: 8, credits: 5 },
        { code: 'ISC-SEG601', name: 'Seguridad Informática',                careerId: isc!._id,  term: 8, credits: 4 },
        { code: 'ISC-NUB701', name: 'Cómputo en la Nube',                  careerId: isc!._id,  term: 9, credits: 4 },
        { code: 'ISC-RES701', name: 'Residencia Profesional ISC',           careerId: isc!._id,  term: 9, credits: 0 },

        // ── IMEC ─────────────────────────────────────────────────────────────
        { code: 'IMEC-MAT101', name: 'Cálculo Diferencial',                 careerId: imec!._id, term: 1, credits: 6 },
        { code: 'IMEC-FIS101', name: 'Física Mecánica',                     careerId: imec!._id, term: 1, credits: 5 },
        { code: 'IMEC-ELE201', name: 'Electrónica Básica',                  careerId: imec!._id, term: 2, credits: 5 },
        { code: 'IMEC-MAQ201', name: 'Elementos de Máquinas',               careerId: imec!._id, term: 2, credits: 5 },
        { code: 'IMEC-CON301', name: 'Control Automático',                  careerId: imec!._id, term: 3, credits: 6 },
        { code: 'IMEC-PRG301', name: 'Programación de Microcontroladores',  careerId: imec!._id, term: 3, credits: 5 },
        { code: 'IMEC-ROB401', name: 'Robótica Industrial',                 careerId: imec!._id, term: 4, credits: 6 },
        { code: 'IMEC-SEN401', name: 'Sensores y Actuadores',               careerId: imec!._id, term: 4, credits: 5 },
        { code: 'IMEC-PLC501', name: 'Automatización con PLC',              careerId: imec!._id, term: 5, credits: 5 },
        { code: 'IMEC-INT601', name: 'Integración Mecatrónica',             careerId: imec!._id, term: 6, credits: 5 },
        { code: 'IMEC-RES701', name: 'Residencia Profesional IMEC',        careerId: imec!._id, term: 7, credits: 0 },

        // ── IND ──────────────────────────────────────────────────────────────
        { code: 'IND-EST101', name: 'Estadística',                          careerId: ind!._id,  term: 1, credits: 5 },
        { code: 'IND-ADM101', name: 'Fundamentos de Administración',        careerId: ind!._id,  term: 1, credits: 5 },
        { code: 'IND-CAL201', name: 'Control de Calidad',                   careerId: ind!._id,  term: 2, credits: 5 },
        { code: 'IND-LOG301', name: 'Logística y Cadena de Suministro',     careerId: ind!._id,  term: 3, credits: 5 },
        { code: 'IND-PRP301', name: 'Planeación y Programación de la Producción', careerId: ind!._id, term: 3, credits: 5 },
        { code: 'IND-SEG401', name: 'Seguridad e Higiene Industrial',       careerId: ind!._id,  term: 4, credits: 4 },
        { code: 'IND-EGO401', name: 'Ergonomía',                            careerId: ind!._id,  term: 4, credits: 4 },
        { code: 'IND-LEA501', name: 'Manufactura Lean',                     careerId: ind!._id,  term: 5, credits: 5 },
        { code: 'IND-PRO601', name: 'Gestión de Proyectos',                 careerId: ind!._id,  term: 6, credits: 4 },
        { code: 'IND-RES701', name: 'Residencia Profesional IND',           careerId: ind!._id,  term: 7, credits: 0 },

        // ── ADM ──────────────────────────────────────────────────────────────
        { code: 'ADM-FUN101', name: 'Fundamentos de Administración',        careerId: adm!._id,  term: 1, credits: 5 },
        { code: 'ADM-CON101', name: 'Contabilidad General',                 careerId: adm!._id,  term: 1, credits: 5 },
        { code: 'ADM-ECO101', name: 'Economía',                             careerId: adm!._id,  term: 1, credits: 4 },
        { code: 'ADM-DER201', name: 'Derecho Empresarial',                  careerId: adm!._id,  term: 2, credits: 4 },
        { code: 'ADM-MKT201', name: 'Mercadotecnia',                        careerId: adm!._id,  term: 2, credits: 5 },
        { code: 'ADM-FIN301', name: 'Finanzas Empresariales',               careerId: adm!._id,  term: 3, credits: 5 },
        { code: 'ADM-RHU301', name: 'Recursos Humanos',                     careerId: adm!._id,  term: 3, credits: 5 },
        { code: 'ADM-MKD401', name: 'Marketing Digital',                    careerId: adm!._id,  term: 4, credits: 4 },
        { code: 'ADM-COM401', name: 'Comercio Internacional',               careerId: adm!._id,  term: 4, credits: 5 },
        { code: 'ADM-PYE501', name: 'Planeación Estratégica',               careerId: adm!._id,  term: 5, credits: 5 },
        { code: 'ADM-EMP601', name: 'Emprendimiento e Innovación',          careerId: adm!._id,  term: 6, credits: 4 },
        { code: 'ADM-RES701', name: 'Residencia Profesional ADM',           careerId: adm!._id,  term: 7, credits: 0 },

        // ── CP ───────────────────────────────────────────────────────────────
        { code: 'CP-CON101', name: 'Contabilidad Básica',                   careerId: cp!._id,   term: 1, credits: 6 },
        { code: 'CP-MAT101', name: 'Matemáticas Financieras',               careerId: cp!._id,   term: 1, credits: 5 },
        { code: 'CP-FIS201', name: 'Contabilidad Fiscal',                   careerId: cp!._id,   term: 2, credits: 6 },
        { code: 'CP-AUD301', name: 'Auditoría',                             careerId: cp!._id,   term: 3, credits: 5 },
        { code: 'CP-IMP301', name: 'Impuestos',                             careerId: cp!._id,   term: 3, credits: 6 },
        { code: 'CP-COS401', name: 'Contabilidad de Costos',                careerId: cp!._id,   term: 4, credits: 5 },
        { code: 'CP-FIN401', name: 'Finanzas Corporativas',                 careerId: cp!._id,   term: 4, credits: 5 },
        { code: 'CP-EFI501', name: 'Estados Financieros',                   careerId: cp!._id,   term: 5, credits: 5 },
        { code: 'CP-RES701', name: 'Residencia Profesional CP',             careerId: cp!._id,   term: 7, credits: 0 },

        // ── GAST ─────────────────────────────────────────────────────────────
        { code: 'GAST-TEC101', name: 'Técnicas Culinarias Básicas',         careerId: gast!._id, term: 1, credits: 6 },
        { code: 'GAST-HIS101', name: 'Historia de la Gastronomía',          careerId: gast!._id, term: 1, credits: 4 },
        { code: 'GAST-NUT101', name: 'Nutrición y Dietética',               careerId: gast!._id, term: 1, credits: 4 },
        { code: 'GAST-PAN201', name: 'Panadería y Repostería',              careerId: gast!._id, term: 2, credits: 5 },
        { code: 'GAST-VIN201', name: 'Enología y Maridaje',                 careerId: gast!._id, term: 2, credits: 4 },
        { code: 'GAST-COC301', name: 'Cocina Internacional',                careerId: gast!._id, term: 3, credits: 6 },
        { code: 'GAST-IYB301', name: 'Inocuidad y Bromatología',            careerId: gast!._id, term: 3, credits: 4 },
        { code: 'GAST-MEN401', name: 'Diseño de Menús',                     careerId: gast!._id, term: 4, credits: 4 },
        { code: 'GAST-RES401', name: 'Gestión de Restaurantes',             careerId: gast!._id, term: 4, credits: 5 },
        { code: 'GAST-COC501', name: 'Cocina Mexicana Contemporánea',       careerId: gast!._id, term: 5, credits: 6 },
        { code: 'GAST-EMP601', name: 'Emprendimiento Gastronómico',         careerId: gast!._id, term: 6, credits: 4 },
        { code: 'GAST-RES701', name: 'Residencia Profesional GAST',         careerId: gast!._id, term: 7, credits: 0 },
    ];

    let creadas = 0;
    let existentes = 0;

    for (const s of SUBJECTS) {
        const result = await Subject.updateOne(
            { code: s.code },
            { $set: s },
            { upsert: true }
        );
        if (result.upsertedCount) creadas++;
        else existentes++;
    }

    console.log(`✔  Materias creadas: ${creadas}  |  Ya existían: ${existentes}`);
    console.log(`✔  Total en catálogo: ${SUBJECTS.length} materias para 6 carreras\n`);

    await mongoose.disconnect();
    console.log('🎉  ¡Listo!\n');
}

seedSubjects().catch((err) => { console.error(err); process.exit(1); });
