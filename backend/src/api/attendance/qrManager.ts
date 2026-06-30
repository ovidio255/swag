import { Response } from 'express';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) throw new Error('JWT_SECRET environment variable is required');

// activeStreams maps groupId to the teacher's active SSE Response connection
export const activeStreams = new Map<string, Response>();

// usedTokens tracks nonces to prevent scanning a QR twice
export const usedTokens = new Set<string>();

// Generates a short-lived token using JWT
export const generateQRToken = (groupId: string, teacherId: string): string => {
    const nonce = crypto.randomUUID();
    const token = jwt.sign(
        { groupId, teacherId, nonce },
        JWT_SECRET,
        { expiresIn: '20s' } // extremely short lived to prevent picture sharing
    );
    return token;
};

// Dispatch a new QR to the teacher's active SSE stream
export const dispatchQRToTeacher = (groupId: string, teacherId: string, studentName?: string) => {
    const res = activeStreams.get(groupId);
    if (!res) return;

    // Send the latest token payload
    const token = generateQRToken(groupId, teacherId);
    
    // Optional: Include the name of the student who just scanned
    const eventPayload = {
        token,
        lastScanned: studentName || null
    };

    res.write(`data: ${JSON.stringify(eventPayload)}\n\n`);
};
