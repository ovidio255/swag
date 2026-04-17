import api from "./api";
import { normalizeArray } from "./responseHelper";

export const createTeacher = (teacher) =>
  api.post("/teachers", teacher).then((r) => r.data);

export const getTeachers = (params = {}) =>
  api.get("/teachers", { params }).then((r) => normalizeArray(r.data));

export const getTeacherById = (id) =>
  api.get(`/teachers/${id}`).then((r) => r.data);

export const getTeacherGroups = (id) =>
  api.get(`/teachers/${id}/groups`).then((r) => normalizeArray(r.data));

export const updateTeacher = (id, data) =>
  api.put(`/teachers/${id}`, data).then((r) => r.data);

export const deleteTeacher = (id) =>
  api.delete(`/teachers/${id}`).then((r) => r.data);
