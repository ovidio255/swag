import { Attendance } from '../../models/Attendance';
import { Enrollment } from '../../models/Enrollment';
import { Session } from '../../models/Session';
import { IAttendance, AttendanceStatus } from '../../models/Attendance';
import { FilterQuery, Types } from 'mongoose';

export interface AttendanceFilters {
    groupId?: string;
    studentId?: string;
    sessionId?: string;
    from?: string;
    to?: string;
}

// Bulk mark attendance for a session
export interface AttendanceRecord {
    studentId: string;
    enrollmentId: string;
    status: AttendanceStatus;
    notes?: string;
}

// Mark attendance by session
export const markAttendanceBySession = async (
    sessionId: string,
    records: AttendanceRecord[],
    markedBy: string
) => {
    const session = await Session.findById(sessionId);
    if (!session) throw new Error('Sesión no encontrada');

    const ops = records.map((r) => ({
        updateOne: {
            filter: {
                sessionId: new Types.ObjectId(sessionId),
                studentId: new Types.ObjectId(r.studentId),
            },
            update: {
                $set: {
                    enrollmentId: new Types.ObjectId(r.enrollmentId),
                    groupId: session.groupId,
                    date: session.date,
                    status: r.status,
                    markedBy: new Types.ObjectId(markedBy),
                    notes: r.notes,
                },
            },
            upsert: true,
        },
    }));

    return Attendance.bulkWrite(ops);
};

// Legacy method - mark attendance by date (for backward compatibility)
export const markAttendance = async (
    groupId: string,
    date: string,
    records: AttendanceRecord[],
    markedBy: string
) => {
    const parsedDate = new Date(date);

    const ops = records.map((r) => ({
        updateOne: {
            filter: {
                studentId: new Types.ObjectId(r.studentId),
                groupId: new Types.ObjectId(groupId),
                date: parsedDate,
            },
            update: {
                $set: {
                    enrollmentId: new Types.ObjectId(r.enrollmentId),
                    status: r.status,
                    markedBy: new Types.ObjectId(markedBy),
                    notes: r.notes,
                },
            },
            upsert: true,
        },
    }));

    return Attendance.bulkWrite(ops);
};

export const getAttendance = async (filters: AttendanceFilters) => {
    const query: FilterQuery<IAttendance> = {};
    if (filters.groupId) query.groupId = filters.groupId;
    if (filters.studentId) query.studentId = filters.studentId;
    if (filters.sessionId) query.sessionId = filters.sessionId;
    if (filters.from || filters.to) {
        query.date = {};
        if (filters.from) query.date.$gte = new Date(filters.from);
        if (filters.to) query.date.$lte = new Date(filters.to);
    }

    return Attendance.find(query)
        .populate('studentId', 'firstName lastName studentNumber')
        .populate('groupId', 'groupCode')
        .populate('sessionId')
        .populate('markedBy', 'firstName lastName')
        .sort({ date: -1 })
        .select('-__v');
};

export const getAttendanceBySession = async (sessionId: string) => {
    return Attendance.find({ sessionId: new Types.ObjectId(sessionId) })
        .populate('studentId', 'firstName lastName studentNumber')
        .populate('markedBy', 'firstName lastName')
        .sort({ createdAt: -1 });
};

export const updateAttendanceRecord = async (id: string, status: AttendanceStatus, notes?: string) =>
    Attendance.findByIdAndUpdate(id, { status, notes }, { new: true });
