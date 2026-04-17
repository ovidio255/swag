import { Schema, model, Document } from 'mongoose';

export type ClassroomType = 'classroom' | 'laboratory';

export interface IClassroom extends Document {
    code: string;
    name: string;
    type: ClassroomType;
    capacity: number;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}

const classroomSchema = new Schema<IClassroom>(
    {
        code: { type: String, required: true, unique: true, trim: true, uppercase: true },
        name: { type: String, required: true, trim: true },
        type: { type: String, enum: ['classroom', 'laboratory'], required: true },
        capacity: { type: Number, required: true, min: 1 },
        isActive: { type: Boolean, default: true },
    },
    { timestamps: true }
);

classroomSchema.index({ type: 1, isActive: 1 });

export const Classroom = model<IClassroom>('Classroom', classroomSchema);
