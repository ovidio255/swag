import { Classroom } from '../../models/Classroom';

export interface ClassroomFilters {
    type?: 'classroom' | 'laboratory';
}

export const getClassrooms = async (filters: ClassroomFilters) => {
    const query: { isActive: boolean; type?: 'classroom' | 'laboratory' } = { isActive: true };
    if (filters.type) query.type = filters.type;

    return Classroom.find(query)
        .sort({ type: 1, code: 1 })
        .select('-__v');
};
