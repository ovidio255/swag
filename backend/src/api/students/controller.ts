 import { Response } from 'express';
import { IRequestWithUser } from '../../middlewares/interfaces';
import * as service from './service';
import { CreateStudentBody } from '../../interfaces/students';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendNotFound, isDuplicateKeyError, handleDuplicateKey } from '../../utils/controllerHelpers';

// ── Helpers ───────────────────────────────────────────────────────────────────
const notFound = (res: Response) =>
    res.status(404).json({ message: 'Alumno no encontrado.' });

const forbidden = (res: Response) =>
    res.status(403).json({ message: 'Acceso denegado.' });

const isStudentOwner = (req: IRequestWithUser, studentNumber: string): boolean => {
    if (req.userData?.role !== 'student') return true;
    return req.userData?.studentNumber?.toUpperCase() === studentNumber.toUpperCase();
};

// ── Por ObjectId ──────────────────────────────────────────────────────────────
export const getStudents = asyncHandler(async (req: IRequestWithUser, res: Response) => {
    const { careerId, term, search, page, limit } = req.query as Record<string, string>;
    const result = await service.getStudents({
        careerId,
        term: term ? Number(term) : undefined,
        search,
        page: page ? Number(page) : 1,
        limit: limit ? Number(limit) : 20,
    });
    res.json(result);
});

export const getStudentById = asyncHandler(async (req: IRequestWithUser, res: Response) => {
    const alumno = await service.getStudentById(req.params.id);
    if (!alumno) return void notFound(res);
    if (req.userData?.role === 'student' && String(alumno.userId) !== req.userData.userId)
        return void forbidden(res);
    res.json(alumno);
});

export const createStudent = async (req: IRequestWithUser, res: Response): Promise<void> => {
    try {
        const result = await service.createStudent(req.body as CreateStudentBody);
        res.status(201).json(result);
    } catch (err: any) {
        if (isDuplicateKeyError(err)) {
            handleDuplicateKey(res, 'El email o la matrícula ya existen.');
            return;
        }
        res.status(500).json({ message: 'Error del servidor.', error: err });
    }
};

export const updateStudent = asyncHandler(async (req: IRequestWithUser, res: Response) => {
    const alumno = await service.updateStudent(req.params.id, req.body);
    if (!alumno) return void notFound(res);
    res.json(alumno);
}, 500, 'Error del servidor.');

export const deleteStudent = asyncHandler(async (req: IRequestWithUser, res: Response) => {
    const alumno = await service.deactivateStudent(req.params.id);
    if (!alumno) return void notFound(res);
    res.json({ message: 'Alumno desactivado correctamente.' });
}, 500, 'Error del servidor.');

export const getStudentGroups = asyncHandler(async (req: IRequestWithUser, res: Response) => {
    res.json(await service.getStudentGroups(req.params.id));
}, 500, 'Error del servidor.');

export const getStudentAttendance = asyncHandler(async (req: IRequestWithUser, res: Response) => {
    const { groupId, from, to } = req.query as Record<string, string>;
    res.json(await service.getStudentAttendance(req.params.id, { groupId, from, to }));
}, 500, 'Error del servidor.');

export const getStudentSchedule = asyncHandler(async (req: IRequestWithUser, res: Response) => {
    res.json(await service.getStudentSchedule(req.params.id));
}, 500, 'Error del servidor.');

// ── Por Matrícula (identificador principal) ───────────────────────────────────
export const getStudentByNumber = asyncHandler(async (req: IRequestWithUser, res: Response) => {
    const { studentNumber } = req.params;
    if (!isStudentOwner(req, studentNumber)) return void forbidden(res);
    const alumno = await service.getStudentByNumber(studentNumber);
    if (!alumno) return void notFound(res);
    res.json(alumno);
}, 500, 'Error del servidor.');

export const getStudentGroupsByNumber = asyncHandler(async (req: IRequestWithUser, res: Response) => {
    const { studentNumber } = req.params;
    if (!isStudentOwner(req, studentNumber)) return void forbidden(res);
    const grupos = await service.getStudentGroupsByNumber(studentNumber);
    if (grupos === null) return void notFound(res);
    res.json(grupos);
}, 500, 'Error del servidor.');

export const getStudentAttendanceByNumber = asyncHandler(async (req: IRequestWithUser, res: Response) => {
    const { studentNumber } = req.params;
    if (!isStudentOwner(req, studentNumber)) return void forbidden(res);
    const { groupId, from, to } = req.query as Record<string, string>;
    const registros = await service.getStudentAttendanceByNumber(studentNumber, { groupId, from, to });
    if (registros === null) return void notFound(res);
    res.json(registros);
}, 500, 'Error del servidor.');

export const getStudentScheduleByNumber = asyncHandler(async (req: IRequestWithUser, res: Response) => {
    const { studentNumber } = req.params;
    if (!isStudentOwner(req, studentNumber)) return void forbidden(res);
    const horario = await service.getStudentScheduleByNumber(studentNumber);
    if (horario === null) return void notFound(res);
    res.json(horario);
}, 500, 'Error del servidor.');
