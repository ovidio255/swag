import jwt from 'jsonwebtoken';

const SECRET = process.env.JWT_SECRET;
if (!SECRET) {
    throw new Error('JWT_SECRET environment variable is not set.');
}

const EXPIRES_IN = '8h';

export interface JwtPayload {
    userId: string;
    email: string;
    role: 'student' | 'teacher' | 'coordinator';
    studentNumber?: string;
    employeeNumber?: string;
    firstName?: string;
    lastName?: string;
}

export const signToken = (payload: JwtPayload): string =>
    jwt.sign(payload, SECRET, { expiresIn: EXPIRES_IN });

export const verifyToken = (token: string): JwtPayload =>
    jwt.verify(token, SECRET) as JwtPayload;