import { Response } from 'express';
import { IRequestWithUser } from '../../middlewares/interfaces';
import * as service from './service';

export const getClassrooms = async (req: IRequestWithUser, res: Response): Promise<void> => {
    try {
        const { type } = req.query as { type?: 'classroom' | 'laboratory' };
        const data = await service.getClassrooms({ type });
        res.json(data);
    } catch (err) {
        console.error('[classrooms]', err);
        res.status(500).json({ message: 'Server error.' });
    }
};
