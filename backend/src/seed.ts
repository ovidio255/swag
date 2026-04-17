/**
 * Seed Script — npm run seed
 * Datos de demostración completos en español.
 * Escenario: Universidad Tecnológica del Centro (UTC)
 * Safe to re-run: omite si el coordinador ya existe.
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

import { User } from './models/User';
import { Career } from './models/Career';
import { Student } from './models/Student';
import { Teacher } from './models/Teacher';
import { Subject } from './models/Subject';
import { Group } from './models/Group';
import { Classroom } from './models/Classroom';
import { Schedule } from './models/Schedule';
import { Enrollment } from './models/Enrollment';
import { Attendance } from './models/Attendance';

const SALT = 10;
        const PASS = 'swag1234';
const hash = (p: string) => bcrypt.hash(p, SALT);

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

const upsertClassrooms = async () => {
    await Promise.all(
        CLASSROOM_CATALOG.map((espacio) =>
            Classroom.updateOne(
                { code: espacio.code },
                { $set: { ...espacio, isActive: true } },
                { upsert: true }
            )
        )
    );
    console.log(`✔  ${CLASSROOM_CATALOG.length} espacios verificados/actualizados`);
};

async function seed() {
    await mongoose.connect(process.env.MONGO_URI as string);
    console.log('✅  Conectado a MongoDB');

    // ── Guard ─────────────────────────────────────────────────────────────────
    const existe = await User.findOne({ email: 'coordinador@utc.edu.mx' });
    if (existe) {
        console.log('ℹ️   La base de datos ya tiene datos. Omitiendo seed.');
        await upsertClassrooms();
        await mongoose.disconnect();
        return;
    }

    // ── 1. Coordinador ────────────────────────────────────────────────────────
    await User.create({
        email: 'coordinador@utc.edu.mx',
        passwordHash: await hash(PASS),
        role: 'coordinator',
    });
    console.log('✔  Coordinador creado');

    // ── 2. Carreras ───────────────────────────────────────────────────────────
    const carrerasData = [
        { name: 'Ingeniería en Sistemas', shortCode: 'ISC', description: 'Ingeniería en Sistemas Computacionales' },
        { name: 'Ingeniería en Mecatrónica', shortCode: 'IMEC', description: 'Ingeniería en Mecatrónica' },
        { name: 'Ingeniería Industrial', shortCode: 'IND', description: 'Ingeniería Industrial' },
        { name: 'Administración de Empresas', shortCode: 'ADM', description: 'Administración de Empresas' },
        { name: 'Contaduría Pública', shortCode: 'CP', description: 'Contaduría Pública' },
        { name: 'Gastronomía', shortCode: 'GAST', description: 'Gastronomía' },
    ];

    const carreras = await Career.insertMany(carrerasData);
    const carreraISC = carreras[0];   // ISC
    const carreraADM = carreras[3];   // ADM
    console.log(`✔  ${carreras.length} carreras creadas`);

    // ── 3. Maestros ───────────────────────────────────────────────────────────
    const datosMaestros = [
        { email: 'garcia@utc.edu.mx', firstName: 'Luis', lastName: 'García Moreno', employeeNumber: 'EMP001', careerId: carreraISC._id },
        { email: 'lopez@utc.edu.mx', firstName: 'Ana', lastName: 'López Ramírez', employeeNumber: 'EMP002', careerId: carreraISC._id },
        { email: 'reyes@utc.edu.mx', firstName: 'Juan', lastName: 'Reyes Castillo', employeeNumber: 'EMP003', careerId: carreraISC._id },
        { email: 'hernandez@utc.edu.mx', firstName: 'Sofía', lastName: 'Hernández Vega', employeeNumber: 'EMP004', careerId: carreraISC._id },
        { email: 'martinez@utc.edu.mx', firstName: 'Carlos', lastName: 'Martínez Soto', employeeNumber: 'EMP005', careerId: carreraADM._id },
    ];

    const maestros = await Promise.all(
        datosMaestros.map(async (m) => {
            const user = await User.create({ email: m.email, passwordHash: await hash(PASS), role: 'teacher' });
            return Teacher.create({ userId: user._id, employeeNumber: m.employeeNumber, firstName: m.firstName, lastName: m.lastName, careerId: m.careerId });
        })
    );
    console.log(`✔  ${maestros.length} maestros creados`);

    // ── 4. Alumnos ────────────────────────────────────────────────────────────
    const datosAlumnos = [
        // ISC — Cuatrimestre 3
        { email: 'a220001@utc.edu.mx', firstName: 'María', lastName: 'Torres Fuentes', studentNumber: 'A220001', careerId: carreraISC._id, term: 3 },
        { email: 'a220002@utc.edu.mx', firstName: 'Carlos', lastName: 'Mendoza Peña', studentNumber: 'A220002', careerId: carreraISC._id, term: 3 },
        { email: 'a220003@utc.edu.mx', firstName: 'Sofía', lastName: 'Ruiz Ángeles', studentNumber: 'A220003', careerId: carreraISC._id, term: 3 },
        { email: 'a220004@utc.edu.mx', firstName: 'Diego', lastName: 'Herrera Salinas', studentNumber: 'A220004', careerId: carreraISC._id, term: 3 },
        { email: 'a220005@utc.edu.mx', firstName: 'Valeria', lastName: 'Castro Domínguez', studentNumber: 'A220005', careerId: carreraISC._id, term: 3 },
        // ISC — Cuatrimestre 6
        { email: 'a200001@utc.edu.mx', firstName: 'Miguel', lastName: 'Flores Jiménez', studentNumber: 'A200001', careerId: carreraISC._id, term: 6 },
        { email: 'a200002@utc.edu.mx', firstName: 'Lucía', lastName: 'Morales Vela', studentNumber: 'A200002', careerId: carreraISC._id, term: 6 },
        // ADM — Cuatrimestre 2
        { email: 'a230001@utc.edu.mx', firstName: 'Andrés', lastName: 'Jiménez Ríos', studentNumber: 'A230001', careerId: carreraADM._id, term: 2 },
        { email: 'a230002@utc.edu.mx', firstName: 'Camila', lastName: 'Vargas Mendoza', studentNumber: 'A230002', careerId: carreraADM._id, term: 2 },
        { email: 'a230003@utc.edu.mx', firstName: 'Pablo', lastName: 'Gutiérrez Leal', studentNumber: 'A230003', careerId: carreraADM._id, term: 2 },
    ];

    const alumnos = await Promise.all(
        datosAlumnos.map(async (a) => {
            const user = await User.create({ email: a.email, passwordHash: await hash(PASS), role: 'student' });
            return Student.create({ userId: user._id, studentNumber: a.studentNumber, firstName: a.firstName, lastName: a.lastName, careerId: a.careerId, term: a.term });
        })
    );
    console.log(`✔  ${alumnos.length} alumnos creados`);

    // ── 5. Materias ─────────────────────────────────────────────────────────
    const materias = await Subject.insertMany([
        { name: 'Cálculo Diferencial', code: 'MAT101', careerId: carreraISC._id, term: 1, credits: 6 },
        { name: 'Fundamentos de Programación', code: 'PRG101', careerId: carreraISC._id, term: 1, credits: 6 },
        { name: 'Programación Orientada a Objetos', code: 'PRG201', careerId: carreraISC._id, term: 3, credits: 6 },
        { name: 'Estructuras de Datos', code: 'PRG202', careerId: carreraISC._id, term: 3, credits: 5 },
        { name: 'Bases de Datos', code: 'BD301', careerId: carreraISC._id, term: 5, credits: 5 },
        { name: 'Redes de Computadoras', code: 'RED401', careerId: carreraISC._id, term: 6, credits: 4 },
        // ADM
        { name: 'Fundamentos de Administración', code: 'ADM101', careerId: carreraADM._id, term: 1, credits: 5 },
        { name: 'Contabilidad General', code: 'CON101', careerId: carreraADM._id, term: 2, credits: 5 },
        { name: 'Mercadotecnia', code: 'MKT201', careerId: carreraADM._id, term: 3, credits: 4 },
    ]);
    console.log(`✔  ${materias.length} materias creadas`);

    // ── 6. Catálogo de espacios (aulas y laboratorios) ─────────────────────
    await upsertClassrooms();

    // ── 7. Grupos ────────────────────────────────────────────────────────────
    const PERIODO = '2026-1';

    const grupos = await Group.insertMany([
        // ISC 3er cuatrimestre
        { period: PERIODO, groupCode: 'ISC3A', careerId: carreraISC._id, capacity: 30, classroom: 'B201' },
        { period: PERIODO, groupCode: 'ISC3B', careerId: carreraISC._id, capacity: 30, classroom: 'LB210' },
        { period: PERIODO, groupCode: 'ISC3C', careerId: carreraISC._id, capacity: 35, classroom: 'A101' },
        // ISC 6to cuatrimestre
        { period: PERIODO, groupCode: 'ISC6A', careerId: carreraISC._id, capacity: 25, classroom: 'LC301' },
        { period: PERIODO, groupCode: 'ISC6B', careerId: carreraISC._id, capacity: 25, classroom: 'C305' },
        // ADM
        { period: PERIODO, groupCode: 'ADM2A', careerId: carreraADM._id, capacity: 30, classroom: 'D101' },
        { period: PERIODO, groupCode: 'ADM2B', careerId: carreraADM._id, capacity: 30, classroom: 'A102' },
    ]);
    console.log(`✔  ${grupos.length} grupos creados`);

    // ── 8. Horarios ──────────────────────────────────────────────────────────
    await Schedule.insertMany([
        { groupId: grupos[0]._id, subjectId: materias[2]._id, teacherId: maestros[1]._id, dayOfWeek: 1, startTime: '08:00', endTime: '10:00', classroom: 'B201' },
        { groupId: grupos[0]._id, subjectId: materias[2]._id, teacherId: maestros[1]._id, dayOfWeek: 3, startTime: '08:00', endTime: '10:00', classroom: 'B201' },
        { groupId: grupos[1]._id, subjectId: materias[3]._id, teacherId: maestros[1]._id, dayOfWeek: 2, startTime: '08:00', endTime: '10:00', classroom: 'LB210' },
        { groupId: grupos[1]._id, subjectId: materias[3]._id, teacherId: maestros[1]._id, dayOfWeek: 4, startTime: '08:00', endTime: '10:00', classroom: 'LB210' },
        { groupId: grupos[2]._id, subjectId: materias[0]._id, teacherId: maestros[0]._id, dayOfWeek: 1, startTime: '10:00', endTime: '12:00', classroom: 'A101' },
        { groupId: grupos[2]._id, subjectId: materias[0]._id, teacherId: maestros[0]._id, dayOfWeek: 5, startTime: '10:00', endTime: '12:00', classroom: 'A101' },
        { groupId: grupos[3]._id, subjectId: materias[4]._id, teacherId: maestros[3]._id, dayOfWeek: 3, startTime: '12:00', endTime: '14:00', classroom: 'LC301' },
        { groupId: grupos[3]._id, subjectId: materias[4]._id, teacherId: maestros[3]._id, dayOfWeek: 5, startTime: '12:00', endTime: '14:00', classroom: 'LC301' },
        { groupId: grupos[4]._id, subjectId: materias[5]._id, teacherId: maestros[2]._id, dayOfWeek: 2, startTime: '14:00', endTime: '16:00', classroom: 'C305' },
        { groupId: grupos[4]._id, subjectId: materias[5]._id, teacherId: maestros[2]._id, dayOfWeek: 4, startTime: '14:00', endTime: '16:00', classroom: 'C305' },
        { groupId: grupos[5]._id, subjectId: materias[7]._id, teacherId: maestros[4]._id, dayOfWeek: 1, startTime: '10:00', endTime: '12:00', classroom: 'D101' },
        { groupId: grupos[5]._id, subjectId: materias[7]._id, teacherId: maestros[4]._id, dayOfWeek: 3, startTime: '10:00', endTime: '12:00', classroom: 'D101' },
        { groupId: grupos[6]._id, subjectId: materias[6]._id, teacherId: maestros[4]._id, dayOfWeek: 2, startTime: '10:00', endTime: '12:00', classroom: 'A102' },
        { groupId: grupos[6]._id, subjectId: materias[6]._id, teacherId: maestros[4]._id, dayOfWeek: 4, startTime: '10:00', endTime: '12:00', classroom: 'A102' },
    ]);
    console.log('✔  Horarios creados');

    // ── 9. Inscripciones ─────────────────────────────────────────────────────
    const pares: [number, number][] = [
        [0, 0], [0, 1], [0, 2],
        [1, 0], [1, 1], [1, 2],
        [2, 0], [2, 1], [2, 2],
        [3, 0], [3, 1],
        [4, 0], [4, 2],
        [5, 3], [5, 4],
        [6, 3], [6, 4],
        [7, 5], [7, 6],
        [8, 5], [8, 6],
        [9, 5], [9, 6],
    ];

    const inscripciones = await Enrollment.insertMany(
        pares.map(([ai, gi]) => ({ studentId: alumnos[ai]._id, groupId: grupos[gi]._id }))
    );
    console.log(`✔  ${inscripciones.length} inscripciones creadas`);

    // ── 10. Asistencias de muestra ────────────────────────────────────────────
    const hoy = new Date();
    const diasHabiles: Date[] = [];
    let dia = new Date(hoy);
    while (diasHabiles.length < 10) {
        dia = new Date(dia.getTime() - 86400000);
        if (dia.getDay() !== 0 && dia.getDay() !== 6) diasHabiles.push(new Date(dia));
    }

    const diasPOO = diasHabiles.filter((d) => d.getDay() === 1 || d.getDay() === 3);
    const inscrPOO = inscripciones.filter(
        (i) => String(i.groupId) === String(grupos[0]._id)
    );

    const estatusPool: ('present' | 'absent' | 'late')[] = [
        'present', 'present', 'present', 'present', 'late', 'absent',
    ];

    const asistencias = [];
    for (const fecha of diasPOO) {
        for (const ins of inscrPOO) {
            asistencias.push({
                enrollmentId: ins._id,
                groupId: grupos[0]._id,
                studentId: ins.studentId,
                date: fecha,
                status: estatusPool[Math.floor(Math.random() * estatusPool.length)],
                markedBy: maestros[1]._id,
            });
        }
    }

    await Attendance.insertMany(asistencias, { ordered: false }).catch(() => null);
    console.log(`✔  ${asistencias.length} registros de asistencia creados`);

    // ── Resumen ───────────────────────────────────────────────────────────────
    console.log('\n🎉  ¡Seed completado!\n');
    console.log('─── Credenciales de acceso (contraseña: swag1234) ────────────');
    console.log('  Coordinador  : coordinador@utc.edu.mx');
    console.log('  Maestro ISC  : garcia@utc.edu.mx       (Luis García)');
    console.log('  Maestro ADM  : martinez@utc.edu.mx     (Carlos Martínez)');
    console.log('  Alumno ISC   : a220001@utc.edu.mx      (María Torres)');
    console.log('  Alumno ADM   : a230001@utc.edu.mx      (Andrés Jiménez)');
    console.log('──────────────────────────────────────────────────────────────\n');

    await mongoose.disconnect();
}

seed().catch((err) => {
    console.error('Error en seed:', err);
    process.exit(1);
});
