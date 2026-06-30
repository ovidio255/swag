import { Response } from 'express';
import { IRequestWithUser } from '../../middlewares/interfaces';
import * as service from './service';
import { Teacher } from '../../models/Teacher';
import { Student } from '../../models/Student';
import { Schedule } from '../../models/Schedule';
import { Session } from '../../models/Session';
import { Enrollment } from '../../models/Enrollment';
import * as qrManager from './qrManager';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret';

export const markAttendance = async (req: IRequestWithUser, res: Response): Promise<void> => {
    try {
        const { groupId, date, records } = req.body as {
            groupId: string;
            date: string;
            records: service.AttendanceRecord[];
        };

        // Get the Teacher document for this user
        const teacher = await Teacher.findOne({ userId: req.userData!.userId });
        if (!teacher) {
            res.status(403).json({ message: 'Only teachers can mark attendance.' });
            return;
        }

        const result = await service.markAttendance(groupId, date, records, String(teacher._id));
        res.status(201).json({ message: 'Attendance marked.', result });
    } catch (err) {
        console.error('[attendance]', err);
        res.status(500).json({ message: 'Server error.' });
    }
};

export const markAttendanceBySession = async (req: IRequestWithUser, res: Response): Promise<void> => {
    try {
        const { sessionId, records } = req.body as {
            sessionId: string;
            records: service.AttendanceRecord[];
        };

        // Get the Teacher document for this user
        const teacher = await Teacher.findOne({ userId: req.userData!.userId });
        if (!teacher) {
            res.status(403).json({ message: 'Only teachers can mark attendance.' });
            return;
        }

        const result = await service.markAttendanceBySession(sessionId, records, String(teacher._id));
        res.status(201).json({ message: 'Attendance marked for session.', result });
    } catch (err: any) {
        res.status(400).json({ message: err.message || 'Server error.' });
    }
};

export const getAttendance = async (req: IRequestWithUser, res: Response): Promise<void> => {
    try {
        const { groupId, studentId, sessionId, from, to } = req.query as Record<string, string>;
        const records = await service.getAttendance({ groupId, studentId, sessionId, from, to });
        res.json(records);
    } catch (err) {
        console.error('[attendance]', err);
        res.status(500).json({ message: 'Server error.' });
    }
};

export const getAttendanceBySession = async (req: IRequestWithUser, res: Response): Promise<void> => {
    try {
        const { sessionId } = req.params;
        const records = await service.getAttendanceBySession(sessionId);
        res.json(records);
    } catch (err) {
        console.error('[attendance]', err);
        res.status(500).json({ message: 'Server error.' });
    }
};

export const updateAttendance = async (req: IRequestWithUser, res: Response): Promise<void> => {
    try {
        const { status, notes } = req.body as { status: 'present' | 'absent' | 'late'; notes?: string };
        const record = await service.updateAttendanceRecord(req.params.id, status, notes);
        if (!record) { res.status(404).json({ message: 'Attendance record not found.' }); return; }
        res.json(record);
    } catch (err) {
        console.error('[attendance]', err);
        res.status(500).json({ message: 'Server error.' });
    }
};

export const streamQR = async (req: IRequestWithUser, res: Response): Promise<void> => {
    try {
        const groupId = req.params.groupId;
        const teacher = await Teacher.findOne({ userId: req.userData!.userId });
        if (!teacher) {
            res.status(403).json({ message: 'No eres un profesor.' });
            return;
        }
        const teacherId = String(teacher._id);
        
        const today = new Date();
        const currentDay = today.getDay();
        const currentMinutes = today.getHours() * 60 + today.getMinutes();
        
        const schedule = await Schedule.findOne({ groupId, teacherId: teacher._id, dayOfWeek: currentDay });
        if (!schedule) {
            res.status(403).json({ message: 'No class scheduled for this group today.' });
            return;
        }
        
        const parseTime = (timeStr: string) => {
            const [h, m] = timeStr.split(':').map(Number);
            return h * 60 + m;
        };
        const startMins = parseTime(schedule.startTime);
        const endMins = parseTime(schedule.endTime);
        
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
        console.error('[attendance/streamQR]', err);
        if (!res.headersSent) {
            res.status(500).json({ message: 'Failed to start QR stream.' });
        }
    }
};

export const scanQR = async (req: IRequestWithUser, res: Response): Promise<void> => {
    try {
        const { token } = req.body as { token: string };
        if (!token) { res.status(400).json({ message: 'Token is missing.' }); return; }
        
        const student = await Student.findOne({ userId: req.userData!.userId });
        if (!student) { res.status(403).json({ message: 'Only students can scan QR codes for attendance.' }); return; }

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

        // Find today's active/scheduled session for this group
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
                [{ studentId: String(student._id), enrollmentId: String(enrollment._id), status: 'present' }],
                String(payload.teacherId)
            );
            // Auto-transition session to in-progress on first scan
            if (activeSession.status === 'scheduled') {
                await Session.findByIdAndUpdate(activeSession._id, { status: 'in-progress' });
            }
        } else {
            // Fallback: legacy date-based record (no session found)
            const todayDate = today.toISOString().split('T')[0];
            await service.markAttendance(groupId, todayDate, [{
                studentId: String(student._id),
                enrollmentId: String(enrollment._id),
                status: 'present'
            }], String(payload.teacherId));
        }

        qrManager.dispatchQRToTeacher(groupId, payload.teacherId, `${student.firstName} ${student.lastName}`);
        
        res.status(200).json({ message: `¡Asistencia registrada! Hola, ${student.firstName} 👋` });
    } catch (err) {
        console.error('[attendance/scanQR]', err);
        res.status(500).json({ message: 'Server error processing scan.' });
    }
};
