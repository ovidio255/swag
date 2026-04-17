import { Schema, model, Document, Types } from 'mongoose';

export interface IGroup extends Document {
    period: string;        // e.g. "2026-1"
    groupCode: string;     // e.g. "ISC3A"
    careerId: Types.ObjectId;  // carrera del grupo (ref: Career)
    capacity: number;
    classroom: string;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}

const groupSchema = new Schema<IGroup>(
    {
        period: { type: String, required: true, trim: true },
        groupCode: { type: String, required: true, trim: true, uppercase: true },
        careerId: { type: Schema.Types.ObjectId, ref: 'Career', required: true },
        capacity: { type: Number, required: true, min: 1, default: 30 },
        classroom: { type: String, required: true, trim: true },
        isActive: { type: Boolean, default: true },
    },
    { timestamps: true }
);

groupSchema.index({ groupCode: 1, period: 1 }, { unique: true });
groupSchema.index({ careerId: 1, period: 1 });

export const Group = model<IGroup>('Group', groupSchema);
