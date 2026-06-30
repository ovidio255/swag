import { Response } from 'express';
import { IRequestWithUser } from '../../middlewares/interfaces';
import { Teacher } from '../../models/Teacher';
import { Student } from '../../models/Student';
import { Group } from '../../models/Group';
import { Subject } from '../../models/Subject';
import { Session } from '../../models/Session';
import { Attendance } from '../../models/Attendance';

export const getStats = async (req: IRequestWithUser, res: Response): Promise<void> => {
    try {
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);
        const todayEnd = new Date();
        todayEnd.setHours(23, 59, 59, 999);

        const [
            teachersCount,
            studentsCount,
            groupsCount,
            subjectsCount,
            todaySessions,
            attendanceStats,
            recentSessions,
            absentsByGroup,
        ] = await Promise.all([
            Teacher.countDocuments({ isActive: true }),
            Student.countDocuments({ isActive: true }),
            Group.countDocuments({ isActive: true }),
            Subject.countDocuments({ isActive: true }),
            Session.find({ date: { $gte: todayStart, $lte: todayEnd } })
                .populate('teacherId', 'firstName lastName')
                .populate('subjectId', 'name')
                .populate('groupId', 'groupCode')
                .sort({ startTime: 1 })
                .lean(),
            Attendance.aggregate([
                { $group: { _id: '$status', count: { $sum: 1 } } }
            ]),
            Session.find({ status: 'completed' })
                .populate('teacherId', 'firstName lastName')
                .populate('subjectId', 'name')
                .populate('groupId', 'groupCode')
                .sort({ date: -1, endTime: -1 })
                .limit(5)
                .lean(),
            Attendance.aggregate([
                { $match: { status: 'absent' } },
                { $group: { _id: '$groupId', absences: { $sum: 1 } } },
                { $sort: { absences: -1 } },
                { $limit: 10 },
                {
                    $lookup: {
                        from: 'groups',
                        localField: '_id',
                        foreignField: '_id',
                        as: 'group',
                    },
                },
                { $unwind: { path: '$group', preserveNullAndEmptyArrays: true } },
                {
                    $project: {
                        groupCode: '$group.groupCode',
                        absences: 1,
                    },
                },
            ]),
        ]);

        const attMap: Record<string, number> = { present: 0, late: 0, absent: 0 };
        for (const a of attendanceStats) attMap[a._id] = a.count;
        const attTotal = attMap.present + attMap.late + attMap.absent;
        const attRate = attTotal > 0 ? Math.round(((attMap.present + attMap.late) / attTotal) * 100) : null;

        const sessionCounts = {
            total: todaySessions.length,
            scheduled: todaySessions.filter(s => s.status === 'scheduled').length,
            inProgress: todaySessions.filter(s => s.status === 'in-progress').length,
            completed: todaySessions.filter(s => s.status === 'completed').length,
        };

        res.json({
            teachers: teachersCount,
            students: studentsCount,
            groups: groupsCount,
            subjects: subjectsCount,
            todaySessions: sessionCounts,
            sessionsToday: todaySessions,
            attendance: {
                total: attTotal,
                present: attMap.present,
                late: attMap.late,
                absent: attMap.absent,
                rate: attRate,
            },
            recentSessions,
            absentsByGroup,
        });
    } catch (err) {
        console.error('[dashboard]', err);
        res.status(500).json({ message: 'Error del servidor.' });
    }
};
