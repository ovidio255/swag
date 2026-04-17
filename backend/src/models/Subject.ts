import { Schema, model, Document, Types } from 'mongoose';

export interface ISubject extends Document {
    name: string;
    code: string;       // clave única, ej. "MAT101"
    careerId: Types.ObjectId;  // carrera a la que pertenece (ref: Career)
    term: number;
    credits?: number;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}

const subjectSchema = new Schema<ISubject>(
    {
        name: { type: String, required: true, trim: true },
        code: { type: String, required: true, unique: true, trim: true, uppercase: true },
        careerId: { type: Schema.Types.ObjectId, ref: 'Career', required: true },
        term: { type: Number, required: true, min: 1, max: 12 },
        credits: { type: Number, min: 1, default: 0 },
        isActive: { type: Boolean, default: true },
    },
    { timestamps: true }
);

subjectSchema.index({ careerId: 1, term: 1 });

export const Subject = model<ISubject>('Subject', subjectSchema);
