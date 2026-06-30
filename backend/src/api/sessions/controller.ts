import { Response } from 'express';
import { IRequestWithUser } from '../../middlewares/interfaces';
import * as service from './service';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendNotFound, requireTeacher, requireStudent } from '../../utils/controllerHelpers';

export const getSessions = asyncHandler(async (req: IRequestWithUser, res: Response) => {
    const { groupId, teacherId, date, status } = req.query as Record<string, string>;
    const sessions = await service.getSessions({ groupId, teacherId, date, status });
    res.json(sessions);
});

export const getSessionById = asyncHandler(async (req: IRequestWithUser, res: Response) => {
    const session = await service.getSessionById(req.params.id);
    if (!session) { sendNotFound(res, 'Sesión'); return; }
    res.json(session);
});

export const createSession = async (req: IRequestWithUser, res: Response): Promise<void> => {
    try {
        const session = await service.createSession(req.body);
        res.status(201).json(session);
    } catch (err: any) {
        res.status(400).json({ message: err.message || 'Error creating session.' });
    }
};

export const updateSession = async (req: IRequestWithUser, res: Response): Promise<void> => {
    try {
        const session = await service.updateSession(req.params.id, req.body);
        if (!session) { sendNotFound(res, 'Sesión'); return; }
        res.json(session);
    } catch (err: any) {
        res.status(400).json({ message: err.message || 'Error updating session.' });
    }
};

export const updateSessionStatus = async (req: IRequestWithUser, res: Response): Promise<void> => {
    try {
        const { status } = req.body as { status: string };
        if (!status) {
            res.status(400).json({ message: 'Status es requerido.' });
            return;
        }
        
        const session = await service.updateSessionStatus(req.params.id, status);
        if (!session) { sendNotFound(res, 'Sesión'); return; }
        res.json(session);
    } catch (err: any) {
        res.status(400).json({ message: err.message || 'Error updating session status.' });
    }
};

export const deleteSession = asyncHandler(async (req: IRequestWithUser, res: Response) => {
    const session = await service.deleteSession(req.params.id);
    if (!session) { sendNotFound(res, 'Sesión'); return; }
    res.json({ message: 'Sesión eliminada correctamente.' });
});

export const getSessionsByGroup = asyncHandler(async (req: IRequestWithUser, res: Response) => {
    const { groupId } = req.params;
    const sessions = await service.getSessionsByGroup(groupId);
    res.json(sessions);
});

export const getSessionsByTeacher = asyncHandler(async (req: IRequestWithUser, res: Response) => {
    let teacherId = req.params.teacherId;
    
    if (!teacherId && req.userData) {
        const id = await requireTeacher(req, res);
        if (!id) return;
        teacherId = id;
    }

    if (!teacherId) {
        res.status(400).json({ message: 'Teacher ID es requerido.' });
        return;
    }

    const sessions = await service.getSessionsByTeacher(teacherId);
    res.json(sessions);
});

export const generateSessions = async (req: IRequestWithUser, res: Response): Promise<void> => {
    try {
        const { scheduleId, startDate, endDate } = req.body as {
            scheduleId: string;
            startDate: string;
            endDate: string;
        };
        if (!scheduleId || !startDate || !endDate) {
            res.status(400).json({ message: 'scheduleId, startDate y endDate son requeridos.' });
            return;
        }
        const result = await service.generateSessionsFromSchedule(scheduleId, startDate, endDate);
        res.status(201).json(result);
    } catch (err: any) {
        res.status(400).json({ message: err.message || 'Error generando sesiones.' });
    }
};

export const generateWeekSessions = async (req: IRequestWithUser, res: Response): Promise<void> => {
    try {
        const weeksAhead = Number(req.query.weeksAhead ?? 0);
        const currentWeek = await service.generateWeekSessions(0);
        const nextWeek = weeksAhead >= 1 ? await service.generateWeekSessions(1) : null;

        res.status(201).json({
            message: 'Sesiones generadas exitosamente.',
            currentWeek,
            ...(nextWeek ? { nextWeek } : {}),
        });
    } catch (err: any) {
        res.status(400).json({ message: err.message || 'Error generando sesiones de la semana.' });
    }
};

export const getTodaySessions = asyncHandler(async (req: IRequestWithUser, res: Response) => {
    const today = new Date().toISOString().split('T')[0];
    const filters: { date: string; teacherId?: string } = { date: today };

    if (req.userData?.role === 'teacher') {
        const teacherId = await requireTeacher(req, res);
        if (!teacherId) return;
        filters.teacherId = teacherId;
    }

    const sessions = await service.getSessions(filters);
    res.json(sessions);
});

export const getCurrentSession = asyncHandler(async (req: IRequestWithUser, res: Response) => {
    const role = req.userData?.role;
    const userId = req.userData?.userId;

    if (!role || !userId) {
        res.status(401).json({ message: 'No autorizado.' });
        return;
    }

    if (role === 'teacher') {
        const teacherId = await requireTeacher(req, res);
        if (!teacherId) return;
        const result = await service.getCurrentSessionForTeacher(teacherId);
        res.json(result);
        return;
    }

    if (role === 'student') {
        const studentResult = await requireStudent(req, res);
        if (!studentResult) return;
        const result = await service.getCurrentSessionForStudent(studentResult.studentId);
        res.json(result);
        return;
    }

    res.status(403).json({ message: 'Ruta disponible para maestro y alumno.' });
});
