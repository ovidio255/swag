import { Response } from 'express';
import { IRequestWithUser } from '../../middlewares/interfaces';
import * as service from './service';
import { CreateTeacherBody } from '../../interfaces/teachers';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendNotFound, isDuplicateKeyError, handleDuplicateKey } from '../../utils/controllerHelpers';

export const getTeachers = asyncHandler(async (req: IRequestWithUser, res: Response) => {
    const { careerId, search, page, limit } = req.query as Record<string, string>;
    const result = await service.getTeachers({
        careerId,
        search,
        page: page ? Number(page) : 1,
        limit: limit ? Number(limit) : 20,
    });
    res.json(result);
});

export const getTeacherById = asyncHandler(async (req: IRequestWithUser, res: Response) => {
    if (req.userData?.role === 'teacher') {
        const teacher = await service.getTeacherById(req.params.id);
        if (!teacher || String(teacher.userId) !== req.userData.userId) {
            res.status(403).json({ message: 'Access denied.' });
            return;
        }
    }
    const teacher = await service.getTeacherById(req.params.id);
    if (!teacher) { sendNotFound(res, 'Teacher'); return; }
    res.json(teacher);
});

export const createTeacher = async (req: IRequestWithUser, res: Response): Promise<void> => {
    try {
        const result = await service.createTeacher(req.body as CreateTeacherBody);
        res.status(201).json(result);
    } catch (err: any) {
        if (isDuplicateKeyError(err)) {
            handleDuplicateKey(res, 'Email or employee ID already exists.');
            return;
        }
        res.status(500).json({ message: 'Server error.', error: err });
    }
};

export const updateTeacher = asyncHandler(async (req: IRequestWithUser, res: Response) => {
    const teacher = await service.updateTeacher(req.params.id, req.body);
    if (!teacher) { sendNotFound(res, 'Teacher'); return; }
    res.json(teacher);
});

export const deleteTeacher = asyncHandler(async (req: IRequestWithUser, res: Response) => {
    const teacher = await service.deactivateTeacher(req.params.id);
    if (!teacher) { sendNotFound(res, 'Teacher'); return; }
    res.json({ message: 'Teacher deactivated successfully.' });
});

export const getTeacherGroups = asyncHandler(async (req: IRequestWithUser, res: Response) => {
    const groups = await service.getTeacherGroups(req.params.id);
    res.json(groups);
});
