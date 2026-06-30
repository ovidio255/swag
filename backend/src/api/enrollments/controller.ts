import { Response } from 'express';
import { IRequestWithUser } from '../../middlewares/interfaces';
import * as service from './service';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendNotFound, isDuplicateKeyError, handleDuplicateKey } from '../../utils/controllerHelpers';

export const getEnrollments = asyncHandler(async (req: IRequestWithUser, res: Response) => {
    const { studentId, groupId, status } = req.query as Record<string, string>;
    const result = await service.getEnrollments({
        studentId,
        groupId,
        status: status as 'active' | 'dropped' | undefined,
    });
    res.json(result);
});

export const getEnrollmentById = asyncHandler(async (req: IRequestWithUser, res: Response) => {
    const enrollment = await service.getEnrollmentById(req.params.id);
    if (!enrollment) { sendNotFound(res, 'Enrollment'); return; }
    res.json(enrollment);
});

export const createEnrollment = async (req: IRequestWithUser, res: Response): Promise<void> => {
    try {
        const { studentId, groupId } = req.body;
        if (!studentId || !groupId) {
            res.status(400).json({ message: 'studentId y groupId son requeridos.' }); return;
        }
        const enrollment = await service.createEnrollment({ studentId, groupId });
        res.status(201).json(enrollment);
    } catch (err: any) {
        if (isDuplicateKeyError(err)) {
            handleDuplicateKey(res, 'El alumno ya está inscrito en este grupo.');
            return;
        }
        const knownMessages = [
            'Grupo o alumno no encontrado.',
            'La carrera del alumno no coincide con la del grupo.',
        ];
        if (knownMessages.includes(err.message)) {
            res.status(400).json({ message: err.message }); return;
        }
        res.status(500).json({ message: 'Server error.', error: err });
    }
};

export const updateEnrollmentStatus = asyncHandler(async (req: IRequestWithUser, res: Response) => {
    const { status } = req.body as { status: 'active' | 'dropped' };
    const enrollment = await service.updateEnrollmentStatus(req.params.id, status);
    if (!enrollment) { sendNotFound(res, 'Enrollment'); return; }
    res.json(enrollment);
});
