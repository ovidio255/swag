import { Response } from 'express';
import { IRequestWithUser } from '../middlewares/interfaces';

type AsyncController = (req: IRequestWithUser, res: Response) => Promise<void>;

export const asyncHandler = (
    fn: AsyncController,
    defaultStatus = 500,
    defaultMessage = 'Server error.'
): AsyncController => {
    return async (req, res) => {
        try {
            await fn(req, res);
        } catch (err: any) {
            const status = err.status ?? defaultStatus;
            const message = err.message ?? defaultMessage;
            res.status(status).json({ message, error: err });
        }
    };
};
