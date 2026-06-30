import { Response } from 'express';
import { IRequestWithUser } from '../../middlewares/interfaces';
import * as service from './service';
import { Schedule } from '../../models/Schedule';
import { Session } from '../../models/Session';
import { Enrollment } from '../../models/Enrollment';
import * as qrManager from './qrManager';
import jwt from 'jsonwebtoken';
import { asyncHandler } from '../../utils/asyncHandler';
import { requireTeacher, requireStudent } from '../../utils/controllerHelpers';
import { parseMinutes } from '../../utils/timeUtils';

const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret';

export const markAttendance = asyncHandler(async (req: IRequestWithUser, res: Response) => {
    const { groupId, date, records } = req.body as {
        groupId: string;
        date: string;
        records: service.AttendanceRecord[];
    };

    const teacherId = await requireTeacher(req, res);
    if (!teacherId) return;

    const result = await service.markAttendance(groupId, date, records, teacherId);
    res.status(201).json({ message: 'Attendance marked.', result });
});

export const markAttendanceBySession = async (req: IRequestWithUser, res: Response): Promise<void> => {
    try {
        const { sessionId, records } = req.body as {
            sessionId: string;
            records: service.AttendanceRecord[];
        };

        const teacherId = await requireTeacher(req, res);
        if (!teacherId) return;

        const result = await service.markAttendanceBySession(sessionId, records, teacherId);
        res.status(201).json({ message: 'Attendance marked for session.', result });
    } catch (err: any) {
        res.status(400).json({ message: err.message || 'Server error.' });
    }
};

export const getAttendance = asyncHandler(async (req: IRequestWithUser, res: Response) => {
    const { groupId, studentId, sessionId, from, to } = req.query as Record<string, string>;
    const records = await service.getAttendance({ groupId, studentId, sessionId, from, to });
    res.json(records);
});

export const getAttendanceBySession = asyncHandler(async (req: IRequestWithUser, res: Response) => {
    const { sessionId } = req.params;
    const records = await service.getAttendanceBySession(sessionId);
    res.json(records);
});

export const updateAttendance = asyncHandler(async (req: IRequestWithUser, res: Response) => {
    const { status, notes } = req.body as { status: 'present' | 'absent' | 'late'; notes?: string };
    const record = await service.updateAttendanceRecord(req.params.id, status, notes);
    if (!record) { res.status(404).json({ message: 'Attendance record not found.' }); return; }
    res.json(record);
});

export const streamQR = async (req: IRequestWithUser, res: Response): Promise<void> => {
    try {
        const groupId = req.params.groupId;
        const teacherId = await requireTeacher(req, res);
        if (!teacherId) return;
        
        const today = new Date();
        const currentDay = today.getDay();
        const currentMinutes = today.getHours() * 60 + today.getMinutes();
        
        const schedule = await Schedule.findOne({ groupId, teacherId, dayOfWeek: currentDay });
        if (!schedule) {
            res.status(403).json({ message: 'No class scheduled for this group today.' });
            return;
        }
        
        const startMins = parseMinutes(schedule.startTime);
        const endMins = parseMinutes(schedule.endTime);
        
        if (currentMinutes < startMins - 15 || currentMinutes > endMins) {
            res.status(403).json({ message: 'Class is not currently active based on schedule.' });
            return;
        }
        
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');
        res.flushHeaders();
        
        qrManager.activeStreams.set(groupId, res);
        qrManager.dispatchQRToTeacher(groupId, teacherId);
        
        const interval = setInterval(() => {
            qrManager.dispatchQRToTeacher(groupId, teacherId);
        }, 20000);
        
        req.on('close', () => {
            clearInterval(interval);
            qrManager.activeStreams.delete(groupId);
        });
    } catch (err) {
        res.status(500).end();
    }
};

export const scanQR = async (req: IRequestWithUser, res: Response): Promise<void> => {
    try {
        const { token } = req.body as { token: string };
        if (!token) { res.status(400).json({ message: 'Token is missing.' }); return; }
        
        const result = await requireStudent(req, res);
        if (!result) return;
        const { studentId, student } = result;

        let payload: any;
        try {
            payload = jwt.verify(token, JWT_SECRET);
        } catch {
            res.status(400).json({ message: 'Invalid or expired QR code.' }); return;
        }

        const { groupId, nonce } = payload;
        
        if (qrManager.usedTokens.has(nonce)) {
            res.status(400).json({ message: 'This QR code was already used.' }); return;
        }
        qrManager.usedTokens.add(nonce);

        const enrollment = await Enrollment.findOne({ studentId: student._id, groupId, status: 'active' });
        if (!enrollment) {
            res.status(403).json({ message: 'You are not enrolled in this group.' }); return;
        }

        const today = new Date();
        const startOfDay = new Date(today); startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date(today); endOfDay.setHours(23, 59, 59, 999);

        const activeSession = await Session.findOne({
            groupId,
            date: { $gte: startOfDay, $lte: endOfDay },
            status: { $in: ['scheduled', 'in-progress'] },
        }).sort({ startTime: 1 });

        if (activeSession) {
            await service.markAttendanceBySession(
                String(activeSession._id),
                [{ studentId, enrollmentId: String(enrollment._id), status: 'present' }],
                String(payload.teacherId)
            );
            if (activeSession.status === 'scheduled') {
                await Session.findByIdAndUpdate(activeSession._id, { status: 'in-progress' });
            }
        } else {
            const todayDate = today.toISOString().split('T')[0];
            await service.markAttendance(groupId, todayDate, [{
                studentId,
                enrollmentId: String(enrollment._id),
                status: 'present'
            }], String(payload.teacherId));
        }

        qrManager.dispatchQRToTeacher(groupId, payload.teacherId, `${student.firstName} ${student.lastName}`);
        
        res.status(200).json({ message: `¡Asistencia registrada! Hola, ${student.firstName} 👋` });
    } catch (err) {
        res.status(500).json({ message: 'Server error processing scan.', error: err });
    }
};
