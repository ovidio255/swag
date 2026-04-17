import { Response } from 'express';
import { IRequestWithUser } from '../../middlewares/interfaces';
import * as service from './service';

export const getCareers = async (req: IRequestWithUser, res: Response): Promise<void> => {
    try {
        const careers = await service.getCareers();
        res.json(careers);
    } catch (err) {
        res.status(500).json({ message: 'Server error.', error: err });
    }
};

export const getCareerById = async (req: IRequestWithUser, res: Response): Promise<void> => {
    try {
        const career = await service.getCareerById(req.params.id);
        if (!career) { res.status(404).json({ message: 'Career not found.' }); return; }
        res.json(career);
    } catch (err) {
        res.status(500).json({ message: 'Server error.', error: err });
    }
};

export const createCareer = async (req: IRequestWithUser, res: Response): Promise<void> => {
    try {
        const career = await service.createCareer(req.body);
        res.status(201).json(career);
    } catch (err: any) {
        if (err.code === 11000) {
            res.status(409).json({ message: 'El nombre o código de carrera ya existe.' });
            return;
        }
        res.status(500).json({ message: 'Server error.', error: err });
    }
};

export const updateCareer = async (req: IRequestWithUser, res: Response): Promise<void> => {
    try {
        const career = await service.updateCareer(req.params.id, req.body);
        if (!career) { res.status(404).json({ message: 'Career not found.' }); return; }
        res.json(career);
    } catch (err) {
        res.status(500).json({ message: 'Server error.', error: err });
    }
};

export const deleteCareer = async (req: IRequestWithUser, res: Response): Promise<void> => {
    try {
        const career = await service.deleteCareer(req.params.id);
        if (!career) { res.status(404).json({ message: 'Career not found.' }); return; }
        res.json({ message: 'Career deactivated successfully.' });
    } catch (err) {
        res.status(500).json({ message: 'Server error.', error: err });
    }
};
