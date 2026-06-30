import { Response } from 'express';
import { IRequestWithUser } from '../../middlewares/interfaces';
import * as service from './service';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendNotFound, isDuplicateKeyError, handleDuplicateKey } from '../../utils/controllerHelpers';

export const getSubjects = asyncHandler(async (req: IRequestWithUser, res: Response) => {
    const { careerId, term, search, page, limit } = req.query as Record<string, string>;
    const result = await service.getSubjects({
        careerId,
        term: term ? Number(term) : undefined,
        search,
        page: page ? Number(page) : 1,
        limit: limit ? Number(limit) : 50,
    });
    res.json(result);
});

export const getSubjectById = asyncHandler(async (req: IRequestWithUser, res: Response) => {
    const subject = await service.getSubjectById(req.params.id);
    if (!subject) { sendNotFound(res, 'Subject'); return; }
    res.json(subject);
});

export const createSubject = async (req: IRequestWithUser, res: Response): Promise<void> => {
    try {
        const subject = await service.createSubject(req.body);
        res.status(201).json(subject);
    } catch (err: any) {
        if (isDuplicateKeyError(err)) {
            handleDuplicateKey(res, 'Subject code already exists.');
            return;
        }
        res.status(500).json({ message: 'Server error.', error: err });
    }
};

export const updateSubject = asyncHandler(async (req: IRequestWithUser, res: Response) => {
    const subject = await service.updateSubject(req.params.id, req.body);
    if (!subject) { sendNotFound(res, 'Subject'); return; }
    res.json(subject);
});

export const deleteSubject = asyncHandler(async (req: IRequestWithUser, res: Response) => {
    const subject = await service.deleteSubject(req.params.id);
    if (!subject) { sendNotFound(res, 'Subject'); return; }
    res.json({ message: 'Subject deactivated successfully.' });
});
