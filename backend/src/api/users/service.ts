import bcrypt from 'bcryptjs';
import { User } from '../../models/User';
import { Student } from '../../models/Student';
import { Teacher } from '../../models/Teacher';
import { CreateStudentBody } from '../../interfaces/students';
import { CreateTeacherBody } from '../../interfaces/teachers';

const SALT_ROUNDS = 10;

export const hashPassword = (plain: string): Promise<string> =>
    bcrypt.hash(plain, SALT_ROUNDS);

// Crea un User + perfil de Estudiante en una sola operación
export const createUserWithStudent = async (data: CreateStudentBody) => {
    const passwordHash = await hashPassword(data.password);
    const user = await User.create({ email: data.email, passwordHash, role: 'student' });

    const student = await Student.create({
        userId: user._id,
        studentNumber: data.studentNumber,
        firstName: data.firstName,
        lastName: data.lastName,
        careerId: data.careerId,
        term: data.term,
    });

    return { user, student };
};

// Crea un User + perfil de Maestro en una sola operación
export const createUserWithTeacher = async (data: CreateTeacherBody) => {
    const passwordHash = await hashPassword(data.password);
    const user = await User.create({ email: data.email, passwordHash, role: 'teacher' });

    const teacher = await Teacher.create({
        userId: user._id,
        employeeNumber: data.employeeNumber,
        firstName: data.firstName,
        lastName: data.lastName,
        careerId: data.careerId,
    });

    return { user, teacher };
};

export const updateUserPassword = async (userId: string, newPassword: string) => {
    const passwordHash = await hashPassword(newPassword);
    return User.findByIdAndUpdate(userId, { passwordHash }, { new: true });
};
