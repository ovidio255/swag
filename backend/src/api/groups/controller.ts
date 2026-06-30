import { Response } from 'express';
import { IRequestWithUser } from '../../middlewares/interfaces';
import * as service from './service';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendNotFound, isDuplicateKeyError, handleDuplicateKey } from '../../utils/controllerHelpers';

export const getGroups = asyncHandler(async (req: IRequestWithUser, res: Response) => {
    const { careerId, groupCode, period, page, limit } = req.query as Record<string, string>;
    const result = await service.getGroups({
        careerId,
        groupCode,
        period,
        page: page ? Number(page) : 1,
        limit: limit ? Number(limit) : 20,
    });
    res.json(result);
});

export const getGroupById = asyncHandler(async (req: IRequestWithUser, res: Response) => {
    const group = await service.getGroupById(req.params.id);
    if (!group) { sendNotFound(res, 'Group'); return; }
    res.json(group);
});

export const createGroup = async (req: IRequestWithUser, res: Response): Promise<void> => {
    try {
        const group = await service.createGroup(req.body);
        res.status(201).json(group);
    } catch (err: any) {
        res.status(400).json({ message: err.message || 'Error creando grupo.' });
    }
};

export const updateGroup = async (req: IRequestWithUser, res: Response): Promise<void> => {
    try {
        const group = await service.updateGroup(req.params.id, req.body);
        if (!group) { sendNotFound(res, 'Group'); return; }
        res.json(group);
    } catch (err: any) {
        res.status(400).json({ message: err.message || 'Error actualizando grupo.' });
    }
};

export const deleteGroup = asyncHandler(async (req: IRequestWithUser, res: Response) => {
    const group = await service.deleteGroup(req.params.id);
    if (!group) { sendNotFound(res, 'Group'); return; }
    res.json({ message: 'Group deactivated successfully.' });
});

export const enrollStudent = async (req: IRequestWithUser, res: Response): Promise<void> => {
    try {
        const { studentId } = req.body as { studentId: string };
        const enrollment = await service.enrollStudent(req.params.id, studentId);
        res.status(201).json(enrollment);
    } catch (err: any) {
        if (isDuplicateKeyError(err)) {
            handleDuplicateKey(res, 'Student is already enrolled in this group.');
            return;
        }
        res.status(500).json({ message: 'Server error.', error: err });
    }
};

export const unenrollStudent = asyncHandler(async (req: IRequestWithUser, res: Response) => {
    const enrollment = await service.unenrollStudent(req.params.id, req.params.studentId);
    if (!enrollment) { sendNotFound(res, 'Enrollment'); return; }
    res.json({ message: 'Student removed from group.' });
});

export const getGroupStudents = asyncHandler(async (req: IRequestWithUser, res: Response) => {
    const students = await service.getGroupStudents(req.params.id);
    res.json(students);
});
