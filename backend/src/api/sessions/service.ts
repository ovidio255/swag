import { Session, ISession } from '../../models/Session';
import { Schedule } from '../../models/Schedule';
import { Attendance } from '../../models/Attendance';
import { Group } from '../../models/Group';
import { Teacher } from '../../models/Teacher';
import { Enrollment } from '../../models/Enrollment';
import { Types } from 'mongoose';

interface CreateSessionRequest {
    scheduleId: string;
    groupId: string;
    teacherId?: string;
    date: string; // ISO date string
    startTime: string; // "HH:MM"
    endTime: string; // "HH:MM"
    classroom: string;
    notes?: string;
}

const parseMinutes = (time: string): number => {
    const [h, m] = time.split(':').map(Number);
    return h * 60 + m;
};

const getDayRange = (dateStr: string) => {
    const dayStart = new Date(`${dateStr}T00:00:00`);
    const dayEnd = new Date(`${dateStr}T23:59:59.999`);
    return { dayStart, dayEnd };
};

const ensureSessionForSchedule = async (
    schedule: any,
    dateStr: string,
    shouldBeInProgress: boolean
) => {
    const { dayStart, dayEnd } = getDayRange(dateStr);

    let session = await Session.findOne({
        scheduleId: schedule._id,
        date: { $gte: dayStart, $lte: dayEnd },
    });

    if (!session) {
        session = await Session.create({
            scheduleId: schedule._id,
            groupId: schedule.groupId,
            teacherId: schedule.teacherId,
            subjectId: schedule.subjectId,
            classroom: schedule.classroom,
            date: new Date(`${dateStr}T12:00:00`),
            startTime: schedule.startTime,
            endTime: schedule.endTime,
            status: shouldBeInProgress ? 'in-progress' : 'scheduled',
        });
    } else if (shouldBeInProgress && session.status === 'scheduled') {
        session.status = 'in-progress';
        await session.save();
    }

    return Session.findById(session._id)
        .populate('groupId')
        .populate('teacherId', 'firstName lastName')
        .populate('subjectId');
};

const pickCurrentAndNextSchedules = (schedules: any[], nowMinutes: number) => {
    const ordered = [...schedules].sort((a, b) => parseMinutes(a.startTime) - parseMinutes(b.startTime));

    const current = ordered.find((s) => {
        const start = parseMinutes(s.startTime);
        const end = parseMinutes(s.endTime);
        return nowMinutes >= start && nowMinutes <= end;
    });

    const next = ordered.find((s) => parseMinutes(s.startTime) > nowMinutes);
    return { current, next };
};

export const getCurrentSessionForTeacher = async (teacherId: string) => {
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    const currentDay = now.getDay();
    const nowMinutes = now.getHours() * 60 + now.getMinutes();

    const schedules = await Schedule.find({ teacherId: new Types.ObjectId(teacherId), dayOfWeek: currentDay })
        .populate('groupId')
        .populate('subjectId')
        .populate('teacherId', 'firstName lastName');

    const { current, next } = pickCurrentAndNextSchedules(schedules, nowMinutes);

    const currentSession = current ? await ensureSessionForSchedule(current, todayStr, true) : null;
    const nextSession = next ? await ensureSessionForSchedule(next, todayStr, false) : null;

    return {
        currentSession: currentSession?.status === 'completed' ? null : currentSession,
        nextSession,
    };
};

export const getCurrentSessionForStudent = async (studentId: string) => {
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    const currentDay = now.getDay();
    const nowMinutes = now.getHours() * 60 + now.getMinutes();

    const enrollments = await Enrollment.find({ studentId: new Types.ObjectId(studentId), status: 'active' }).select('groupId');
    const groupIds = enrollments.map((e) => e.groupId);

    const schedules = await Schedule.find({ groupId: { $in: groupIds }, dayOfWeek: currentDay })
        .populate('groupId')
        .populate('subjectId')
        .populate('teacherId', 'firstName lastName');

    const { current, next } = pickCurrentAndNextSchedules(schedules, nowMinutes);

    const currentSession = current ? await ensureSessionForSchedule(current, todayStr, true) : null;
    const nextSession = next ? await ensureSessionForSchedule(next, todayStr, false) : null;

    return { currentSession, nextSession };
};

// Validar que no haya conflictos de horario
export const validateScheduleConflicts = async (
    groupId: string,
    teacherId: string,
    date: string,
    startTime: string,
    endTime: string,
    excludeSessionId?: string
): Promise<{ valid: boolean; message?: string }> => {
    try {
        // Check if group already has a session at this time
        const groupConflict = await Session.findOne({
            groupId: new Types.ObjectId(groupId),
            date: new Date(date),
            $or: [
                // Session overlaps with new session
                {
                    startTime: { $lt: endTime },
                    endTime: { $gt: startTime }
                }
            ],
            _id: { $ne: excludeSessionId ? new Types.ObjectId(excludeSessionId) : undefined }
        });

        if (groupConflict) {
            return {
                valid: false,
                message: `El grupo ya tiene una sesión en ese horario (${groupConflict.startTime} - ${groupConflict.endTime})`
            };
        }

        // Check if teacher already has a session at this time
        const teacherConflict = await Session.findOne({
            teacherId: new Types.ObjectId(teacherId),
            date: new Date(date),
            $or: [
                {
                    startTime: { $lt: endTime },
                    endTime: { $gt: startTime }
                }
            ],
            _id: { $ne: excludeSessionId ? new Types.ObjectId(excludeSessionId) : undefined }
        });

        if (teacherConflict) {
            return {
                valid: false,
                message: `El profesor ya tiene una sesión asignada en ese horario (${teacherConflict.startTime} - ${teacherConflict.endTime})`
            };
        }

        return { valid: true };
    } catch (err) {
        throw err;
    }
};

export const getSessions = async (filters?: {
    groupId?: string;
    teacherId?: string;
    date?: string;
    status?: string;
}): Promise<ISession[]> => {
    try {
        const query: any = {};
        
        if (filters?.groupId) query.groupId = new Types.ObjectId(filters.groupId);
        if (filters?.teacherId) query.teacherId = new Types.ObjectId(filters.teacherId);
        if (filters?.status) query.status = filters.status;
        if (filters?.date) {
            const startOfDay = new Date(filters.date);
            startOfDay.setHours(0, 0, 0, 0);
            const endOfDay = new Date(filters.date);
            endOfDay.setHours(23, 59, 59, 999);
            query.date = { $gte: startOfDay, $lte: endOfDay };
        }

        return await Session.find(query)
            .populate('groupId')
            .populate('teacherId', 'firstName lastName')
            .populate('subjectId')
            .sort({ date: 1, startTime: 1 });
    } catch (err) {
        throw err;
    }
};

export const getSessionById = async (sessionId: string): Promise<ISession | null> => {
    try {
        return await Session.findById(sessionId)
            .populate('groupId')
            .populate('teacherId', 'firstName lastName')
            .populate('subjectId')
            .populate('scheduleId');
    } catch (err) {
        throw err;
    }
};

export const createSession = async (data: CreateSessionRequest): Promise<ISession> => {
    try {
        // Validate schedule exists
        const schedule = await Schedule.findById(data.scheduleId);
        if (!schedule) {
            throw new Error('Horario no encontrado');
        }

        // Validate group exists
        const group = await Group.findById(data.groupId);
        if (!group) {
            throw new Error('Grupo no encontrado');
        }

        // Validate teacher exists (assigned in schedule)
        const teacher = await Teacher.findById(schedule.teacherId);
        if (!teacher) {
            throw new Error('Profesor no encontrado');
        }

        // Check for schedule conflicts
        const conflictCheck = await validateScheduleConflicts(
            data.groupId,
            String(schedule.teacherId),
            data.date,
            data.startTime,
            data.endTime
        );

        if (!conflictCheck.valid) {
            throw new Error(conflictCheck.message);
        }

        // Validate time format
        const timeRegex = /^([0-1][0-9]|2[0-3]):[0-5][0-9]$/;
        if (!timeRegex.test(data.startTime) || !timeRegex.test(data.endTime)) {
            throw new Error('Formato de hora inválido. Use HH:MM');
        }

        if (data.startTime >= data.endTime) {
            throw new Error('La hora de inicio debe ser anterior a la hora de fin');
        }

        const session = await Session.create({
            scheduleId: data.scheduleId,
            groupId: data.groupId,
            teacherId: schedule.teacherId,
            subjectId: schedule.subjectId,
            date: new Date(data.date),
            startTime: data.startTime,
            endTime: data.endTime,
            classroom: data.classroom,
            notes: data.notes,
            status: 'scheduled'
        });

        return await session.populate(['groupId', 'teacherId', 'subjectId', 'scheduleId']);
    } catch (err) {
        throw err;
    }
};

export const updateSession = async (
    sessionId: string,
    data: Partial<CreateSessionRequest>
): Promise<ISession | null> => {
    try {
        const session = await Session.findById(sessionId);
        if (!session) return null;

        // If updating date/time, validate conflicts
        if (data.date || data.startTime || data.endTime || data.teacherId || data.groupId) {
            const groupId = data.groupId || String(session.groupId);
            const teacherId = data.teacherId || String(session.teacherId);
            const date = data.date || new Date(session.date).toISOString().split('T')[0];
            const startTime = data.startTime || session.startTime;
            const endTime = data.endTime || session.endTime;

            const conflictCheck = await validateScheduleConflicts(
                groupId,
                teacherId,
                date,
                startTime,
                endTime,
                sessionId
            );

            if (!conflictCheck.valid) {
                throw new Error(conflictCheck.message);
            }
        }

        if (data.classroom) session.classroom = data.classroom;
        if (data.notes !== undefined) session.notes = data.notes;
        if (data.startTime) session.startTime = data.startTime;
        if (data.endTime) session.endTime = data.endTime;
        if (data.date) session.date = new Date(data.date);
        if (data.teacherId) session.teacherId = new Types.ObjectId(data.teacherId);
        if (data.groupId) session.groupId = new Types.ObjectId(data.groupId);
        if (data.scheduleId) session.scheduleId = new Types.ObjectId(data.scheduleId);

        await session.save();
        return await session.populate(['groupId', 'teacherId', 'subjectId', 'scheduleId']);
    } catch (err) {
        throw err;
    }
};

export const updateSessionStatus = async (
    sessionId: string,
    status: string
): Promise<ISession | null> => {
    try {
        const validStatuses = ['scheduled', 'in-progress', 'completed', 'cancelled'];
        if (!validStatuses.includes(status)) {
            throw new Error('Estado de sesión inválido');
        }

        return await Session.findByIdAndUpdate(
            sessionId,
            { status },
            { new: true }
        ).populate(['groupId', 'teacherId', 'subjectId']);
    } catch (err) {
        throw err;
    }
};

export const deleteSession = async (sessionId: string): Promise<ISession | null> => {
    try {
        // Delete associated attendance records
        await Attendance.deleteMany({ sessionId: new Types.ObjectId(sessionId) });
        
        return await Session.findByIdAndDelete(sessionId);
    } catch (err) {
        throw err;
    }
};

export const getSessionsByGroup = async (groupId: string): Promise<ISession[]> => {
    try {
        return await Session.find({ groupId: new Types.ObjectId(groupId) })
            .populate('teacherId', 'firstName lastName')
            .populate('subjectId')
            .sort({ date: 1, startTime: 1 });
    } catch (err) {
        throw err;
    }
};

export const getSessionsByTeacher = async (teacherId: string): Promise<ISession[]> => {
    try {
        return await Session.find({ teacherId: new Types.ObjectId(teacherId) })
            .populate('groupId')
            .populate('subjectId')
            .sort({ date: 1, startTime: 1 });
    } catch (err) {
        throw err;
    }
};

// Generate all sessions for a schedule between two dates (one per matching weekday)
export const generateSessionsFromSchedule = async (
    scheduleId: string,
    startDate: string,
    endDate: string
): Promise<{ created: number; skipped: number }> => {
    const schedule = await Schedule.findById(scheduleId);
    if (!schedule) throw new Error('Horario no encontrado');

    const group = await Group.findById(schedule.groupId);
    if (!group) throw new Error('Grupo no encontrado');

    const start = new Date(startDate + 'T12:00:00');
    const end = new Date(endDate + 'T12:00:00');
    if (start > end) throw new Error('La fecha de inicio debe ser anterior a la fecha de fin');

    let created = 0;
    let skipped = 0;
    const current = new Date(start);

    while (current <= end) {
        if (current.getDay() === schedule.dayOfWeek) {
            const dateStr = current.toISOString().split('T')[0];
            const dayStart = new Date(dateStr + 'T00:00:00');
            const dayEnd = new Date(dateStr + 'T23:59:59');

            const existing = await Session.findOne({
                groupId: schedule.groupId,
                date: { $gte: dayStart, $lte: dayEnd },
                startTime: schedule.startTime,
                endTime: schedule.endTime,
            });

            if (!existing) {
                const conflict = await validateScheduleConflicts(
                    String(schedule.groupId),
                    String(schedule.teacherId),
                    dateStr,
                    schedule.startTime,
                    schedule.endTime
                );
                if (conflict.valid) {
                    await Session.create({
                        scheduleId: schedule._id,
                        groupId: schedule.groupId,
                        teacherId: schedule.teacherId,
                        subjectId: schedule.subjectId,
                        date: new Date(dateStr + 'T12:00:00'),
                        startTime: schedule.startTime,
                        endTime: schedule.endTime,
                        classroom: schedule.classroom,
                        status: 'scheduled',
                    });
                    created++;
                } else {
                    skipped++;
                }
            } else {
                skipped++;
            }
        }
        current.setDate(current.getDate() + 1);
    }

    return { created, skipped };
};

// ──────────────────────────────────────────────
// Auto-generate sessions for all schedules for a given week
// ──────────────────────────────────────────────
export const generateWeekSessions = async (
    weeksAhead: number = 0
): Promise<{ totalCreated: number; totalSkipped: number; schedulesProcessed: number }> => {
    const now = new Date();
    // Get Monday of the target week
    const dayOfWeek = now.getDay(); // 0=Sun
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const monday = new Date(now);
    monday.setDate(now.getDate() + diffToMonday + weeksAhead * 7);
    monday.setHours(0, 0, 0, 0);

    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);

    const startDate = monday.toISOString().split('T')[0];
    const endDate = sunday.toISOString().split('T')[0];

    const schedules = await Schedule.find({});

    let totalCreated = 0;
    let totalSkipped = 0;

    for (const schedule of schedules) {
        const result = await generateSessionsFromSchedule(
            String(schedule._id),
            startDate,
            endDate
        );
        totalCreated += result.created;
        totalSkipped += result.skipped;
    }

    return { totalCreated, totalSkipped, schedulesProcessed: schedules.length };
};
