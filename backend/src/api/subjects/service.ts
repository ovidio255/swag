import { Subject, ISubject } from '../../models/Subject';
import { FilterQuery } from 'mongoose';
import { paginatedQuery } from '../../utils/paginatedQuery';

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
        const regex = new RegExp(search, 'i');
        query.$or = [{ name: regex }, { code: regex }];
    }

    return paginatedQuery(Subject, query, {
        page,
        limit,
        populate: [{ path: 'careerId', select: 'name shortCode' }],
    });
};

export const getSubjectById = async (id: string) =>
    Subject.findById(id).populate('careerId', 'name shortCode').select('-__v');

export const createSubject = async (body: Partial<ISubject>) =>
    Subject.create(body);

export const updateSubject = async (id: string, body: Partial<ISubject>) =>
    Subject.findByIdAndUpdate(id, body, { new: true, runValidators: true });

export const deleteSubject = async (id: string) =>
    Subject.findByIdAndUpdate(id, { isActive: false }, { new: true });
