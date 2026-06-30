import { Response } from 'express';
import { IRequestWithUser } from '../../middlewares/interfaces';
import * as service from './service';
import bcrypt from 'bcryptjs';
import { User } from '../../models/User';

export const updatePassword = async (req: IRequestWithUser, res: Response): Promise<void> => {
    try {
        const { currentPassword, newPassword } = req.body;
        const targetUserId = req.params.id;

        // Validar si es el mismo usuario o un admin/coordinador
        if (req.userData?.role !== 'coordinator' && req.userData?.userId !== targetUserId) {
            res.status(403).json({ message: 'No tienes permiso para actualizar esta contraseña.' });
            return;
        }

        const user = await User.findById(targetUserId);
        if (!user) {
            res.status(404).json({ message: 'Usuario no encontrado.' });
            return;
        }

        // Si es el mismo usuario cambiándolo, requerimos contraseña actual
        if (req.userData?.role !== 'coordinator') {
            if (!currentPassword) {
                res.status(400).json({ message: 'Debes proveer la contraseña actual.' });
                return;
            }
            const valid = await bcrypt.compare(currentPassword, user.passwordHash);
            if (!valid) {
                res.status(401).json({ message: 'La contraseña actual es incorrecta.' });
                return;
            }
        }

        await service.updateUserPassword(targetUserId, newPassword);

        res.json({ message: 'Contraseña actualizada correctamente.' });
    } catch (err) {
        console.error('[users/updatePassword]', err);
        res.status(500).json({ message: 'Error interno del servidor.' });
    }
};
