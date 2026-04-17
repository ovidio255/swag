import { Schedule } from '../../models/Schedule';
import { ISchedule } from '../../models/Schedule';
import { Group } from '../../models/Group';
import { FilterQuery } from 'mongoose';

export interface ScheduleFilters {
    groupId?: string;
    teacherId?: string;
    dayOfWeek?: number;
}

export const getSchedules = async (filters: ScheduleFilters) => {
    const query: FilterQuery<ISchedule> = {};
    if (filters.groupId) query.groupId = filters.groupId;
    if (filters.teacherId) query.teacherId = filters.teacherId;
    if (filters.dayOfWeek !== undefined) query.dayOfWeek = filters.dayOfWeek;

    return Schedule.find(query)
        .populate('groupId', 'groupCode period classroom')
        .populate('subjectId', 'name code')
        .populate('teacherId', 'firstName lastName')
        .select('-__v');
};

const validateOverlap = async (scheduleData: Partial<ISchedule>, excludeId?: string) => {
    if (
        scheduleData.dayOfWeek === undefined ||
        !scheduleData.startTime ||
        !scheduleData.endTime ||
        !scheduleData.groupId ||
        !scheduleData.teacherId ||
        !scheduleData.classroom
    ) {
        return;
    }

    const group = await Group.findById(scheduleData.groupId);
    if (!group) throw new Error('Grupo no encontrado.');

    const dailySchedules = await Schedule.find({ dayOfWeek: scheduleData.dayOfWeek });

    for (const sched of dailySchedules) {
        if (excludeId && sched.id === excludeId) continue;

        if (scheduleData.startTime < sched.endTime && scheduleData.endTime > sched.startTime) {
            if (sched.classroom === scheduleData.classroom) {
                const error: any = new Error(`El aula ${sched.classroom} ya está ocupada en este horario.`);
                error.status = 400; throw error;
            }
            if (String(sched.teacherId) === String(scheduleData.teacherId)) {
                const error: any = new Error('El maestro ya tiene otra clase programada en este horario.');
                error.status = 400; throw error;
            }
            if (String(sched.groupId) === String(scheduleData.groupId)) {
                const error: any = new Error('El grupo ya tiene otra materia programada en este horario.');
                error.status = 400; throw error;
            }
        }
    }
};

export const createSchedule = async (body: Partial<ISchedule>) => {
    await validateOverlap(body);
    return Schedule.create(body);
};

export const getScheduleById = async (id: string) =>
    Schedule.findById(id)
        .populate('groupId', 'groupCode period classroom')
        .populate('subjectId', 'name code')
        .populate('teacherId', 'firstName lastName')
        .select('-__v');

export const updateSchedule = async (id: string, body: Partial<ISchedule>) => {
    const existing = await Schedule.findById(id);
    if (!existing) return null;
    const updateData = { ...existing.toObject(), ...body };
    await validateOverlap(updateData, id);
    return Schedule.findByIdAndUpdate(id, body, { new: true, runValidators: true });
};

export const deleteSchedule = async (id: string) =>
    Schedule.findByIdAndDelete(id);
