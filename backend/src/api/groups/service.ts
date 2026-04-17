import { Group } from '../../models/Group';
import { Student } from '../../models/Student';
import { Enrollment } from '../../models/Enrollment';
import { FilterQuery } from 'mongoose';
import { IGroup } from '../../models/Group';

export interface GroupFilters {
    careerId?: string;
    period?: string;
    groupCode?: string;
    page?: number;
    limit?: number;
}

export const getGroups = async (filters: GroupFilters) => {
    const { careerId, groupCode, period, page = 1, limit = 20 } = filters;
    const query: FilterQuery<IGroup> = { isActive: true };

    if (careerId) query.careerId = careerId;
    if (groupCode) query.groupCode = { $regex: groupCode, $options: 'i' };
    if (period) query.period = period;

    const [data, total] = await Promise.all([
        Group.find(query)
            .skip((page - 1) * limit)
            .limit(limit)
            .populate('careerId', 'name shortCode')
            .select('-__v'),
        Group.countDocuments(query),
    ]);

    return { data, total, page, limit };
};

export const getGroupById = async (id: string) =>
    Group.findById(id)
        .populate('careerId', 'name shortCode')
        .select('-__v');

export const createGroup = async (body: Partial<IGroup>) => {
    if (!body.groupCode || !body.period || !body.classroom || !body.careerId) {
        throw new Error('groupCode, period, classroom y careerId son requeridos.');
    }

    return Group.create({ ...body, groupCode: body.groupCode.toUpperCase() });
};

export const updateGroup = async (id: string, body: Partial<IGroup>) =>
    Group.findByIdAndUpdate(
        id,
        { ...body, ...(body.groupCode ? { groupCode: body.groupCode.toUpperCase() } : {}) },
        { new: true, runValidators: true }
    );

export const deleteGroup = async (id: string) =>
    Group.findByIdAndUpdate(id, { isActive: false }, { new: true });

export const enrollStudent = async (groupId: string, studentId: string) => {
    // Validate career match
    const [group, student] = await Promise.all([
        Group.findById(groupId),
        Student.findById(studentId),
    ]);
    if (!group || !student) throw new Error('Grupo o alumno no encontrado.');
    if (String(group.careerId) !== String(student.careerId)) {
        throw new Error('La carrera del alumno no coincide con la del grupo.');
    }
    return Enrollment.create({ groupId, studentId });
};

export const unenrollStudent = async (groupId: string, studentId: string) =>
    Enrollment.findOneAndUpdate(
        { groupId, studentId },
        { status: 'dropped' },
        { new: true }
    );

export const getGroupStudents = async (groupId: string) =>
    Enrollment.find({ groupId, status: 'active' })
        .populate('studentId', 'firstName lastName studentNumber careerId term')
        .select('-__v');
