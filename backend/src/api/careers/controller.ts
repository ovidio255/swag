import { Response } from 'express';
import { IRequestWithUser } from '../../middlewares/interfaces';
import * as service from './service';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendNotFound, isDuplicateKeyError, handleDuplicateKey } from '../../utils/controllerHelpers';

export const getCareers = asyncHandler(async (_req: IRequestWithUser, res: Response) => {
    const careers = await service.getCareers();
    res.json(careers);
});

export const getCareerById = asyncHandler(async (req: IRequestWithUser, res: Response) => {
    const career = await service.getCareerById(req.params.id);
    if (!career) { sendNotFound(res, 'Career'); return; }
    res.json(career);
});

export const createCareer = async (req: IRequestWithUser, res: Response): Promise<void> => {
    try {
        const career = await service.createCareer(req.body);
        res.status(201).json(career);
    } catch (err: any) {
        if (isDuplicateKeyError(err)) {
            handleDuplicateKey(res, 'El nombre o código de carrera ya existe.');
            return;
        }
        res.status(500).json({ message: 'Server error.', error: err });
    }
};

export const updateCareer = asyncHandler(async (req: IRequestWithUser, res: Response) => {
    const career = await service.updateCareer(req.params.id, req.body);
    if (!career) { sendNotFound(res, 'Career'); return; }
    res.json(career);
});

export const deleteCareer = asyncHandler(async (req: IRequestWithUser, res: Response) => {
    const career = await service.deleteCareer(req.params.id);
    if (!career) { sendNotFound(res, 'Career'); return; }
    res.json({ message: 'Career deactivated successfully.' });
});
