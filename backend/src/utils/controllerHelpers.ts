import { Response } from 'express';
import { IRequestWithUser } from '../middlewares/interfaces';
import { Teacher } from '../models/Teacher';
import { Student } from '../models/Student';

export const sendNotFound = (res: Response, entity: string): void => {
    res.status(404).json({ message: `${entity} not found.` });
};

export const handleDuplicateKey = (res: Response, message: string): void => {
    res.status(409).json({ message });
};

export const isDuplicateKeyError = (err: any): boolean =>
    err?.code === 11000;

export const requireTeacher = async (
    req: IRequestWithUser,
    res: Response
): Promise<string | null> => {
    const teacher = await Teacher.findOne({ userId: req.userData!.userId });
    if (!teacher) {
        res.status(403).json({ message: 'No eres un profesor.' });
        return null;
    }
    return String(teacher._id);
};

export const requireStudent = async (
    req: IRequestWithUser,
    res: Response
): Promise<{ studentId: string; student: any } | null> => {
    const student = await Student.findOne({ userId: req.userData!.userId });
    if (!student) {
        res.status(403).json({ message: 'No eres un alumno.' });
        return null;
    }
    return { studentId: String(student._id), student };
};
