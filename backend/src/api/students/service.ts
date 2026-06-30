import { Student, IStudent } from '../../models/Student';
import { User } from '../../models/User';
import { Enrollment } from '../../models/Enrollment';
import { Attendance } from '../../models/Attendance';
import { Schedule } from '../../models/Schedule';
import { createUserWithStudent } from '../users/service';
import { StudentFilters, UpdateStudentBody } from '../../interfaces/students';
import { FilterQuery } from 'mongoose';
import { paginatedQuery } from '../../utils/paginatedQuery';
import { withStudentByNumber } from '../../utils/studentLookup';

export const getStudents = async (filters: StudentFilters) => {
    const { careerId, term, search, page = 1, limit = 20 } = filters;
    const query: FilterQuery<IStudent> = { isActive: true };

    if (careerId) query.careerId = careerId;
    if (term) query.term = term;
    if (search) {
        const regex = new RegExp(search, 'i');
        query.$or = [{ firstName: regex }, { lastName: regex }, { studentNumber: regex }];
    }

    return paginatedQuery(Student, query, {
        page,
        limit,
        populate: [
            { path: 'userId', select: 'email' },
            { path: 'careerId', select: 'name shortCode' },
        ],
    });
};

export const getStudentById = async (id: string) =>
    Student.findById(id).populate('userId', 'email').populate('careerId', 'name shortCode').select('-__v');

export const getStudentByNumber = async (studentNumber: string) =>
    Student.findOne({ studentNumber: studentNumber.toUpperCase(), isActive: true })
        .populate('userId', 'email')
        .populate('careerId', 'name shortCode')
        .select('-__v');

export const getStudentGroupsByNumber = async (studentNumber: string) =>
    withStudentByNumber(studentNumber, getStudentGroups);

export const getStudentAttendanceByNumber = async (
    studentNumber: string,
    filters: { groupId?: string; from?: string; to?: string }
) =>
    withStudentByNumber(studentNumber, (id) => getStudentAttendance(id, filters));

export const getStudentScheduleByNumber = async (studentNumber: string) =>
    withStudentByNumber(studentNumber, getStudentSchedule);

export const createStudent = async (body: Parameters<typeof createUserWithStudent>[0]) =>
    createUserWithStudent(body);

export const updateStudent = async (id: string, body: UpdateStudentBody) =>
    Student.findByIdAndUpdate(id, body, { new: true, runValidators: true });

export const deactivateStudent = async (id: string) => {
    const student = await Student.findByIdAndUpdate(id, { isActive: false }, { new: true });
    if (student) await User.findByIdAndUpdate(student.userId, { isActive: false });
    return student;
};

export const getStudentGroups = async (studentId: string) =>
    Enrollment.find({ studentId, status: 'active' })
        .populate({ path: 'groupId', populate: { path: 'careerId', select: 'name shortCode' } })
        .select('-__v');

export const getStudentAttendance = async (
    studentId: string,
    filters: { groupId?: string; from?: string; to?: string }
) => {
    const query: FilterQuery<typeof Attendance> = { studentId };
    if (filters.groupId) query.groupId = filters.groupId;
    if (filters.from || filters.to) {
        query.date = {};
        if (filters.from) query.date.$gte = new Date(filters.from);
        if (filters.to) query.date.$lte = new Date(filters.to);
    }

    return Attendance.find(query)
        .populate('groupId', 'groupCode')
        .sort({ date: -1 })
        .select('-__v');
};

export const getStudentSchedule = async (studentId: string) => {
    const enrollments = await Enrollment.find({ studentId, status: 'active' }).select('groupId');
    const groupIds = enrollments.map((e) => e.groupId);
    return Schedule.find({ groupId: { $in: groupIds } })
        .populate('groupId', 'groupCode period classroom')
        .populate('subjectId', 'name code')
        .populate('teacherId', 'firstName lastName')
        .select('-__v');
};
