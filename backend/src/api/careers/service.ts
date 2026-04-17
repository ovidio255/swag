import { Career, ICareer } from '../../models/Career';

export const getCareers = async () =>
    Career.find({ isActive: true }).select('-__v').sort({ name: 1 });

export const getCareerById = async (id: string) =>
    Career.findById(id).select('-__v');

export const createCareer = async (body: Partial<ICareer>) =>
    Career.create(body);

export const updateCareer = async (id: string, body: Partial<ICareer>) =>
    Career.findByIdAndUpdate(id, body, { new: true, runValidators: true });

export const deleteCareer = async (id: string) =>
    Career.findByIdAndUpdate(id, { isActive: false }, { new: true });
