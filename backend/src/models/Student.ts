import { Schema, model, Document, Types } from 'mongoose';

export interface IStudent extends Document {
    userId: Types.ObjectId;
    studentNumber: string;       // número de matrícula único
    firstName: string;
    lastName: string;
    careerId: Types.ObjectId;    // carrera (ref: Career)
    term: number;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}

const studentSchema = new Schema<IStudent>(
    {
        userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
        studentNumber: { type: String, required: true, unique: true, trim: true, uppercase: true },
        firstName: { type: String, required: true, trim: true },
        lastName: { type: String, required: true, trim: true },
        careerId: { type: Schema.Types.ObjectId, ref: 'Career', required: true },
        term: { type: Number, required: true, min: 1, max: 12 },
        isActive: { type: Boolean, default: true },
    },
    { timestamps: true }
);

studentSchema.index({ careerId: 1, term: 1 });

export const Student = model<IStudent>('Student', studentSchema);
