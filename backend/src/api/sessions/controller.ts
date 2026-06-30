import { Response } from 'express';
import { IRequestWithUser } from '../../middlewares/interfaces';
import * as service from './service';
import { Teacher } from '../../models/Teacher';
import { Student } from '../../models/Student';

export const getSessions = async (req: IRequestWithUser, res: Response): Promise<void> => {
    try {
        const { groupId, teacherId, date, status } = req.query as Record<string, string>;
        const sessions = await service.getSessions({
            groupId,
            teacherId,
            date,
            status
        });
        res.json(sessions);
    } catch (err) {
        console.error('[sessions]', err);
        res.status(500).json({ message: 'Server error.' });
    }
};

export const getSessionById = async (req: IRequestWithUser, res: Response): Promise<void> => {
    try {
        const session = await service.getSessionById(req.params.id);
        if (!session) {
            res.status(404).json({ message: 'Sesión no encontrada.' });
            return;
        }
        res.json(session);
    } catch (err) {
        console.error('[sessions]', err);
        res.status(500).json({ message: 'Server error.' });
    }
};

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
        if (!session) {
            res.status(404).json({ message: 'Sesión no encontrada.' });
            return;
        }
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
        if (!session) {
            res.status(404).json({ message: 'Sesión no encontrada.' });
            return;
        }
        res.json(session);
    } catch (err: any) {
        res.status(400).json({ message: err.message || 'Error updating session status.' });
    }
};

export const deleteSession = async (req: IRequestWithUser, res: Response): Promise<void> => {
    try {
        const session = await service.deleteSession(req.params.id);
        if (!session) {
            res.status(404).json({ message: 'Sesión no encontrada.' });
            return;
        }
        res.json({ message: 'Sesión eliminada correctamente.' });
    } catch (err) {
        console.error('[sessions]', err);
        res.status(500).json({ message: 'Server error.' });
    }
};

export const getSessionsByGroup = async (req: IRequestWithUser, res: Response): Promise<void> => {
    try {
        const { groupId } = req.params;
        const sessions = await service.getSessionsByGroup(groupId);
        res.json(sessions);
    } catch (err) {
        console.error('[sessions]', err);
        res.status(500).json({ message: 'Server error.' });
    }
};

export const getSessionsByTeacher = async (req: IRequestWithUser, res: Response): Promise<void> => {
    try {
        let teacherId = req.params.teacherId;
        
        // If not provided, get current user's teacher profile
        if (!teacherId && req.userData) {
            const teacher = await Teacher.findOne({ userId: req.userData.userId });
            if (!teacher) {
                res.status(403).json({ message: 'No eres un profesor.' });
                return;
            }
            teacherId = String(teacher._id);
        }

        if (!teacherId) {
            res.status(400).json({ message: 'Teacher ID es requerido.' });
            return;
        }

        const sessions = await service.getSessionsByTeacher(teacherId);
        res.json(sessions);
    } catch (err) {
        console.error('[sessions]', err);
        res.status(500).json({ message: 'Server error.' });
    }
};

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

export const getTodaySessions = async (req: IRequestWithUser, res: Response): Promise<void> => {
    try {
        const today = new Date().toISOString().split('T')[0];
        const filters: { date: string; teacherId?: string } = { date: today };

        if (req.userData?.role === 'teacher') {
            const teacher = await Teacher.findOne({ userId: req.userData.userId });
            if (teacher) filters.teacherId = String(teacher._id);
        }

        const sessions = await service.getSessions(filters);
        res.json(sessions);
    } catch (err) {
        console.error('[sessions]', err);
        res.status(500).json({ message: 'Server error.' });
    }
};

export const getCurrentSession = async (req: IRequestWithUser, res: Response): Promise<void> => {
    try {
        const role = req.userData?.role;
        const userId = req.userData?.userId;

        if (!role || !userId) {
            res.status(401).json({ message: 'No autorizado.' });
            return;
        }

        if (role === 'teacher') {
            const teacher = await Teacher.findOne({ userId });
            if (!teacher) {
                res.status(403).json({ message: 'No eres un profesor.' });
                return;
            }
            const result = await service.getCurrentSessionForTeacher(String(teacher._id));
            res.json(result);
            return;
        }

        if (role === 'student') {
            const student = await Student.findOne({ userId });
            if (!student) {
                res.status(403).json({ message: 'No eres un alumno.' });
                return;
            }
            const result = await service.getCurrentSessionForStudent(String(student._id));
            res.json(result);
            return;
        }

        res.status(403).json({ message: 'Ruta disponible para maestro y alumno.' });
    } catch (err) {
        console.error('[sessions]', err);
        res.status(500).json({ message: 'Server error.' });
    }
};
