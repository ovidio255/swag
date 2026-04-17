import { Schema, model, Document } from 'mongoose';

export interface ICareer extends Document {
    name: string;
    shortCode: string;   // e.g. "ISC", "IMEC", "IND", "ADM", "CP", "GAST"
    description?: string;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}

const careerSchema = new Schema<ICareer>(
    {
        name: { type: String, required: true, unique: true, trim: true },
        shortCode: { type: String, required: true, unique: true, trim: true, uppercase: true },
        description: { type: String, trim: true },
        isActive: { type: Boolean, default: true },
    },
    { timestamps: true }
);

export const Career = model<ICareer>('Career', careerSchema);
