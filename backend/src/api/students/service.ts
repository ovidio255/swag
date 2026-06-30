import { Student, IStudent } from '../../models/Student';
import { User } from '../../models/User';
import { Enrollment } from '../../models/Enrollment';
import { Attendance } from '../../models/Attendance';
import { Schedule } from '../../models/Schedule';
import { createUserWithStudent, hashPassword } from '../users/service';
import { StudentFilters, UpdateStudentBody } from '../../interfaces/students';
import { FilterQuery } from 'mongoose';

export const getStudents = async (filters: StudentFilters) => {
    const { careerId, term, search, page = 1, limit = 20 } = filters;
    const query: FilterQuery<IStudent> = { isActive: true };

    if (careerId) query.careerId = careerId;
    if (term) query.term = term;
    if (search) {
        const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(escaped, 'i');
        query.$or = [{ firstName: regex }, { lastName: regex }, { studentNumber: regex }];
    }

    const [data, total] = await Promise.all([
        Student.find(query)
            .skip((page - 1) * limit)
            .limit(limit)
            .populate('userId', 'email')
            .populate('careerId', 'name shortCode')
            .select('-__v'),
        Student.countDocuments(query),
    ]);

    return { data, total, page, limit };
};

export const getStudentById = async (id: string) =>
    Student.findById(id).populate('userId', 'email').populate('careerId', 'name shortCode').select('-__v');

// Buscar alumno por matrícula (identificador principal)
export const getStudentByNumber = async (studentNumber: string) =>
    Student.findOne({ studentNumber: studentNumber.toUpperCase(), isActive: true })
        .populate('userId', 'email')
        .populate('careerId', 'name shortCode')
        .select('-__v');

// Obtener los grupos de un alumno usando su matrícula
export const getStudentGroupsByNumber = async (studentNumber: string) => {
    const student = await Student.findOne({ studentNumber: studentNumber.toUpperCase(), isActive: true });
    if (!student) return null;
    return getStudentGroups(String(student._id));
};

// Obtener asistencias de un alumno usando su matrícula
export const getStudentAttendanceByNumber = async (
    studentNumber: string,
    filters: { groupId?: string; from?: string; to?: string }
) => {
    const student = await Student.findOne({ studentNumber: studentNumber.toUpperCase(), isActive: true });
    if (!student) return null;
    return getStudentAttendance(String(student._id), filters);
};

// Obtener horario de un alumno usando su matrícula
export const getStudentScheduleByNumber = async (studentNumber: string) => {
    const student = await Student.findOne({ studentNumber: studentNumber.toUpperCase(), isActive: true });
    if (!student) return null;
    return getStudentSchedule(String(student._id));
};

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
