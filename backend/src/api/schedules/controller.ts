import { Response } from 'express';
import { IRequestWithUser } from '../../middlewares/interfaces';
import * as service from './service';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendNotFound } from '../../utils/controllerHelpers';

export const getSchedules = asyncHandler(async (req: IRequestWithUser, res: Response) => {
    const { groupId, teacherId, dayOfWeek } = req.query as Record<string, string>;
    const result = await service.getSchedules({
        groupId,
        teacherId,
        dayOfWeek: dayOfWeek !== undefined ? Number(dayOfWeek) : undefined,
    });
    res.json(result);
});

export const createSchedule = asyncHandler(async (req: IRequestWithUser, res: Response) => {
    const schedule = await service.createSchedule(req.body);
    res.status(201).json(schedule);
});

export const updateSchedule = asyncHandler(async (req: IRequestWithUser, res: Response) => {
    const schedule = await service.updateSchedule(req.params.id, req.body);
    if (!schedule) { sendNotFound(res, 'Schedule'); return; }
    res.json(schedule);
});

export const getScheduleById = asyncHandler(async (req: IRequestWithUser, res: Response) => {
    const schedule = await service.getScheduleById(req.params.id);
    if (!schedule) { sendNotFound(res, 'Schedule'); return; }
    res.json(schedule);
});

export const deleteSchedule = asyncHandler(async (req: IRequestWithUser, res: Response) => {
    const schedule = await service.deleteSchedule(req.params.id);
    if (!schedule) { sendNotFound(res, 'Schedule'); return; }
    res.json({ message: 'Schedule deleted successfully.' });
});
