import { Response } from 'express';
import bcrypt from 'bcryptjs';
import { User } from '../../models/User';
import { Student } from '../../models/Student';
import { Teacher } from '../../models/Teacher';
import { signToken } from '../../config/jwt';
import { IRequestWithUser } from '../../middlewares/interfaces';

// POST /api/auth/login
export const login = async (req: IRequestWithUser, res: Response): Promise<void> => {
    try {
        const { email, password } = req.body as { email: string; password: string };

        const user = await User.findOne({ email: email.toLowerCase(), isActive: true });
        if (!user) {
            res.status(401).json({ message: 'Credenciales inválidas.' });
            return;
        }

        const valid = await bcrypt.compare(password, user.passwordHash);
        if (!valid) {
            res.status(401).json({ message: 'Credenciales inválidas.' });
            return;
        }

        // Enriquecer el token con datos extra según el rol
        let studentNumber: string | undefined;
        let employeeNumber: string | undefined;
        let firstName: string | undefined;
        let lastName: string | undefined;

        if (user.role === 'student') {
            const student = await Student.findOne({ userId: user._id }).select('studentNumber firstName lastName');
            if (student) {
                studentNumber = student.studentNumber;
                firstName = student.firstName;
                lastName = student.lastName;
            }
        } else if (user.role === 'teacher') {
            const teacher = await Teacher.findOne({ userId: user._id }).select('employeeNumber firstName lastName');
            if (teacher) {
                employeeNumber = teacher.employeeNumber;
                firstName = teacher.firstName;
                lastName = teacher.lastName;
            }
        }

        const token = signToken({
            userId: user.id,
            email: user.email,
            role: user.role,
            studentNumber,
            employeeNumber,
            firstName,
            lastName,
        });

        res.json({
            token,
            user: {
                id: user.id,
                email: user.email,
                role: user.role,
                studentNumber,
                employeeNumber,
                firstName,
                lastName,
            },
        });
    } catch (err) {
        console.error('[auth/login]', err);
        res.status(500).json({ message: 'Error del servidor.' });
    }
};

// GET /api/auth/me
export const me = async (req: IRequestWithUser, res: Response): Promise<void> => {
    try {
        const { userId, role } = req.userData!;

        let profile = null;
        if (role === 'student') {
            profile = await Student.findOne({ userId }).populate('userId', 'email').populate('careerId', 'name shortCode').select('-__v');
        } else if (role === 'teacher') {
            profile = await Teacher.findOne({ userId }).populate('userId', 'email').populate('careerId', 'name shortCode').select('-__v');
        }

        const user = await User.findById(userId).select('email role isActive');

        res.json({ user, profile });
    } catch (err) {
        console.error('[auth/me]', err);
        res.status(500).json({ message: 'Error del servidor.' });
    }
};
