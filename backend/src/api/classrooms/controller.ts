import { Response } from 'express';
import { IRequestWithUser } from '../../middlewares/interfaces';
import * as service from './service';
import { asyncHandler } from '../../utils/asyncHandler';

export const getClassrooms = asyncHandler(async (req: IRequestWithUser, res: Response) => {
    const { type } = req.query as { type?: 'classroom' | 'laboratory' };
    const data = await service.getClassrooms({ type });
    res.json(data);
});
