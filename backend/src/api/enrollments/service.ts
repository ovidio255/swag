import { Enrollment } from '../../models/Enrollment';
import { FilterQuery } from 'mongoose';
import { IEnrollment } from '../../models/Enrollment';

export type EnrollmentStatusFilter = 'active' | 'dropped';

export interface EnrollmentFilters {
    studentId?: string;
    groupId?: string;
    status?: EnrollmentStatusFilter;
}

export const getEnrollments = async (filters: EnrollmentFilters) => {
    const query: FilterQuery<IEnrollment> = {};
    if (filters.studentId) query.studentId = filters.studentId;
    if (filters.groupId) query.groupId = filters.groupId;
    if (filters.status) query.status = filters.status;

    return Enrollment.find(query)
        .populate({ path: 'studentId', select: 'firstName lastName studentNumber careerId term', populate: { path: 'careerId', select: 'name shortCode' } })
        .populate({ path: 'groupId', select: 'groupCode period classroom capacity careerId', populate: { path: 'careerId', select: 'name shortCode' } })
        .select('-__v');
};

export const getEnrollmentById = async (id: string) =>
    Enrollment.findById(id)
        .populate({ path: 'studentId', select: 'firstName lastName studentNumber careerId', populate: { path: 'careerId', select: 'name shortCode' } })
        .populate({ path: 'groupId', populate: { path: 'careerId', select: 'name shortCode' } })
        .select('-__v');

export const createEnrollment = async (body: Pick<IEnrollment, 'studentId' | 'groupId'>) => {
    const [group, student] = await Promise.all([
        (await import('../groups/service')).getGroupById(String(body.groupId)),
        (await import('../../models/Student')).Student.findById(body.studentId),
    ]);
    if (!group || !student) throw new Error('Grupo o alumno no encontrado.');
    if (String((group as any).careerId?._id ?? group.careerId) !== String((student as any).careerId)) {
        throw new Error('La carrera del alumno no coincide con la del grupo.');
    }
    return Enrollment.create(body);
};

export const updateEnrollmentStatus = async (id: string, status: 'active' | 'dropped') =>
    Enrollment.findByIdAndUpdate(id, { status }, { new: true });
