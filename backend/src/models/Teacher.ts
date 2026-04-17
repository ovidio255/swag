import { Schema, model, Document, Types } from 'mongoose';

export interface ITeacher extends Document {
    userId: Types.ObjectId;
    employeeNumber: string;   // número de empleado único
    firstName: string;
    lastName: string;
    careerId: Types.ObjectId;  // carrera donde imparte clase (ref: Career)
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}

const teacherSchema = new Schema<ITeacher>(
    {
        userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
        employeeNumber: { type: String, required: true, unique: true, trim: true, uppercase: true },
        firstName: { type: String, required: true, trim: true },
        lastName: { type: String, required: true, trim: true },
        careerId: { type: Schema.Types.ObjectId, ref: 'Career', required: true },
        isActive: { type: Boolean, default: true },
    },
    { timestamps: true }
);

teacherSchema.index({ careerId: 1 });

export const Teacher = model<ITeacher>('Teacher', teacherSchema);
