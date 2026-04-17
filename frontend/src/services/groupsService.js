import api from "./api";
import { normalizeArray } from "./responseHelper";

export const createGroup = (group) =>
  api.post("/groups", group).then((r) => r.data);

export const getGroups = (params = {}) =>
  api.get("/groups", { params }).then((r) => normalizeArray(r.data));

export const getGroupById = (id) =>
  api.get(`/groups/${id}`).then((r) => r.data);

export const getGroupStudents = (id) =>
  api.get(`/groups/${id}/students`).then((r) => normalizeArray(r.data));

export const enrollStudentInGroup = (groupId, studentId) =>
  api.post(`/groups/${groupId}/enroll`, { studentId }).then((r) => r.data);

export const removeStudentFromGroup = (groupId, studentId) =>
  api.delete(`/groups/${groupId}/enroll/${studentId}`).then((r) => r.data);

export const updateGroup = (id, data) =>
  api.put(`/groups/${id}`, data).then((r) => r.data);

export const deleteGroup = (id) =>
  api.delete(`/groups/${id}`).then((r) => r.data);

export default {
  createGroup,
  getGroups,
  getGroupById,
  getGroupStudents,
  enrollStudentInGroup,
  removeStudentFromGroup,
  updateGroup,
  deleteGroup,
};
