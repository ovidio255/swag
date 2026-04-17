import api from "./api";
import { normalizeArray } from "./responseHelper";

export const createSchedule = (schedule) =>
  api.post("/schedules", schedule).then((r) => r.data);

export const getSchedules = (params = {}) =>
  api.get("/schedules", { params }).then((r) => normalizeArray(r.data));

export const getScheduleById = (id) =>
  api.get(`/schedules/${id}`).then((r) => r.data);

export const updateSchedule = (id, data) =>
  api.put(`/schedules/${id}`, data).then((r) => r.data);

export const deleteSchedule = (id) =>
  api.delete(`/schedules/${id}`).then((r) => r.data);

export default {
  createSchedule,
  getSchedules,
  getScheduleById,
  updateSchedule,
  deleteSchedule,
};
