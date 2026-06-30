import { Subject, ISubject } from '../../models/Subject';
import { FilterQuery } from 'mongoose';

export interface SubjectFilters {
    careerId?: string;
    term?: number;
    search?: string;
    page?: number;
    limit?: number;
}

export const getSubjects = async (filters: SubjectFilters) => {
    const { careerId, term, search, page = 1, limit = 50 } = filters;
    const query: FilterQuery<ISubject> = { isActive: true };

    if (careerId) query.careerId = careerId;
    if (term) query.term = term;
    if (search) {
        const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(escaped, 'i');
        query.$or = [{ name: regex }, { code: regex }];
    }

    const [data, total] = await Promise.all([
        Subject.find(query)
            .skip((page - 1) * limit)
            .limit(limit)
            .populate('careerId', 'name shortCode')
            .select('-__v'),
        Subject.countDocuments(query),
    ]);

    return { data, total, page, limit };
};

export const getSubjectById = async (id: string) =>
    Subject.findById(id).populate('careerId', 'name shortCode').select('-__v');

export const createSubject = async (body: Partial<ISubject>) =>
    Subject.create(body);

export const updateSubject = async (id: string, body: Partial<ISubject>) =>
    Subject.findByIdAndUpdate(id, body, { new: true, runValidators: true });

export const deleteSubject = async (id: string) =>
    Subject.findByIdAndUpdate(id, { isActive: false }, { new: true });
