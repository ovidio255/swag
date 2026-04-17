import { Schema, model, Document, Types } from 'mongoose';

export type SessionStatus = 'scheduled' | 'in-progress' | 'completed' | 'cancelled';

export interface ISession extends Document {
    scheduleId: Types.ObjectId;
    groupId: Types.ObjectId;
    teacherId: Types.ObjectId;
    subjectId: Types.ObjectId;
    classroom: string;
    date: Date;  // Specific date of the session
    startTime: string;  // "HH:MM"
    endTime: string;    // "HH:MM"
    status: SessionStatus;
    notes?: string;
    createdAt: Date;
    updatedAt: Date;
}

const sessionSchema = new Schema<ISession>(
    {
        scheduleId: { type: Schema.Types.ObjectId, ref: 'Schedule', required: true },
        groupId: { type: Schema.Types.ObjectId, ref: 'Group', required: true },
        teacherId: { type: Schema.Types.ObjectId, ref: 'Teacher', required: true },
        subjectId: { type: Schema.Types.ObjectId, ref: 'Subject', required: true },
        classroom: { type: String, required: true, trim: true },
        date: { type: Date, required: true },
        startTime: { type: String, required: true },
        endTime: { type: String, required: true },
        status: { 
            type: String, 
            enum: ['scheduled', 'in-progress', 'completed', 'cancelled'], 
            default: 'scheduled'
        },
        notes: { type: String, trim: true },
    },
    { timestamps: true }
);

// Indexes for efficient queries
sessionSchema.index({ groupId: 1, date: 1 });
sessionSchema.index({ teacherId: 1, date: 1 });
sessionSchema.index({ scheduleId: 1 });
sessionSchema.index({ date: 1, startTime: 1, endTime: 1 });

// Ensure one session per group per date at same time
sessionSchema.index({ groupId: 1, date: 1, startTime: 1, endTime: 1 }, { unique: true });

export const Session = model<ISession>('Session', sessionSchema);
