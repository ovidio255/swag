import { Student } from '../models/Student';

export const findActiveStudentByNumber = async (studentNumber: string) =>
    Student.findOne({ studentNumber: studentNumber.toUpperCase(), isActive: true });

export const withStudentByNumber = async <T>(
    studentNumber: string,
    fn: (studentId: string) => Promise<T>
): Promise<T | null> => {
    const student = await findActiveStudentByNumber(studentNumber);
    if (!student) return null;
    return fn(String(student._id));
};
