/**
 * migrate.ts — Vincula datos existentes a carreras y crea horarios si no existen.
 * Ejecutar: npm run migrate
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import { Career } from './models/Career';
import { Teacher } from './models/Teacher';
import { Student } from './models/Student';
import { Subject } from './models/Subject';
import { Group } from './models/Group';
import { Enrollment } from './models/Enrollment';
import { Schedule } from './models/Schedule';

async function migrate() {
    await mongoose.connect(process.env.MONGO_URI as string);
    console.log('✅  Conectado a MongoDB\n');

    // ── Obtener carreras ──────────────────────────────────────────────────────
    const isc  = await Career.findOne({ shortCode: 'ISC' });
    const adm  = await Career.findOne({ shortCode: 'ADM' });

    if (!isc || !adm) {
        console.error('❌  Carreras no encontradas. Ejecuta primero: npm run seed:careers');
        process.exit(1);
    }
    console.log(`✔  Carreras: ISC (${isc._id})  ADM (${adm._id})`);

    // ── Parchear Maestros sin careerId ────────────────────────────────────────
    const iscTeachers = ['EMP001','EMP002','EMP003','EMP004'];
    const admTeachers = ['EMP005'];

    for (const emp of iscTeachers) {
        const r = await Teacher.updateOne({ employeeNumber: emp, careerId: { $exists: false } }, { $set: { careerId: isc._id } });
        if (r.modifiedCount) console.log(`  Maestro ${emp} → ISC`);
    }
    for (const emp of admTeachers) {
        const r = await Teacher.updateOne({ employeeNumber: emp, careerId: { $exists: false } }, { $set: { careerId: adm._id } });
        if (r.modifiedCount) console.log(`  Maestro ${emp} → ADM`);
    }

    // Cualquier maestro restante sin careerId → ISC
    const sinCarreraMaestro = await Teacher.updateMany({ careerId: { $exists: false } }, { $set: { careerId: isc._id } });
    if (sinCarreraMaestro.modifiedCount) console.log(`  ${sinCarreraMaestro.modifiedCount} maestros sin carrera → ISC`);
    console.log('✔  Maestros actualizados');

    // ── Parchear Alumnos sin careerId ─────────────────────────────────────────
    const iscStudents = ['A220001','A220002','A220003','A220004','A220005','A200001','A200002'];
    const admStudents = ['A230001','A230002','A230003'];

    for (const num of iscStudents) {
        await Student.updateOne({ studentNumber: num, careerId: { $exists: false } }, { $set: { careerId: isc._id } });
    }
    for (const num of admStudents) {
        await Student.updateOne({ studentNumber: num, careerId: { $exists: false } }, { $set: { careerId: adm._id } });
    }
    const sinCarreraAlumno = await Student.updateMany({ careerId: { $exists: false } }, { $set: { careerId: isc._id } });
    if (sinCarreraAlumno.modifiedCount) console.log(`  ${sinCarreraAlumno.modifiedCount} alumnos sin carrera → ISC`);
    console.log('✔  Alumnos actualizados');

    // ── Parchear Materias sin careerId ────────────────────────────────────────
    const admCodes = ['ADM101','CON101','MKT201'];
    await Subject.updateMany({ code: { $in: admCodes }, careerId: { $exists: false } }, { $set: { careerId: adm._id } });
    await Subject.updateMany({ careerId: { $exists: false } }, { $set: { careerId: isc._id } });
    console.log('✔  Materias actualizadas');

    // ── Parchear Grupos sin careerId ──────────────────────────────────────────
    const admGroups = ['ADM2A','ADM2B'];
    await Group.updateMany({ groupCode: { $in: admGroups }, careerId: { $exists: false } }, { $set: { careerId: adm._id } });
    await Group.updateMany({ careerId: { $exists: false } }, { $set: { careerId: isc._id } });
    console.log('✔  Grupos actualizados');

    // ── Crear horarios si no existen ──────────────────────────────────────────
    const horarioCount = await Schedule.countDocuments();
    if (horarioCount === 0) {
        console.log('\n  No hay horarios. Creando...');

        const grupos   = await Group.find().limit(7);
        const materias = await Subject.find().limit(9);
        const maestros = await Teacher.find().limit(5);

        if (grupos.length < 2 || materias.length < 2 || maestros.length < 1) {
            console.log('  ⚠️  Datos insuficientes para crear horarios automáticamente.');
        } else {
            // Horario de prueba: hoy, 12:15 – 13:15
            const g0 = grupos[0];
            const m0 = materias[0];
            const t0 = maestros[0];
            const hoy = new Date().getDay(); // 0=Dom … 6=Sáb

            await Schedule.create({
                groupId: g0._id,
                subjectId: m0._id,
                teacherId: t0._id,
                dayOfWeek: hoy === 0 ? 1 : hoy,
                startTime: '12:15',
                endTime: '13:15',
                classroom: g0.classroom || 'A101',
            });
            console.log(`  ✔  Horario de prueba: ${g0.groupCode} | ${m0.name} | ${t0.firstName} | 12:15–13:15`);
        }
    } else {
        console.log(`✔  Ya existen ${horarioCount} horarios — no se modificaron`);
    }

    // ── Resumen ───────────────────────────────────────────────────────────────
    const counts = await Promise.all([
        Career.countDocuments(),
        Teacher.countDocuments(),
        Student.countDocuments(),
        Subject.countDocuments(),
        Group.countDocuments(),
        Schedule.countDocuments(),
        Enrollment.countDocuments(),
    ]);
    console.log('\n📊  Estado actual:');
    console.log(`  Carreras: ${counts[0]}  |  Maestros: ${counts[1]}  |  Alumnos: ${counts[2]}`);
    console.log(`  Materias: ${counts[3]}  |  Grupos:   ${counts[4]}  |  Horarios: ${counts[5]}  |  Inscripciones: ${counts[6]}`);
    console.log('\n🎉  Migración completada\n');

    await mongoose.disconnect();
}

migrate().catch((err) => { console.error(err); process.exit(1); });
