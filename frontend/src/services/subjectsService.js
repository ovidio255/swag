import api from "./api";
import { normalizeArray } from "./responseHelper";

export const createSubject = (subject) =>
  api.post("/subjects", subject).then((r) => r.data);

export const getSubjects = (params = {}) =>
  api.get("/subjects", { params }).then((r) => normalizeArray(r.data));

export const getSubjectById = (id) =>
  api.get(`/subjects/${id}`).then((r) => r.data);

export const updateSubject = (id, data) =>
  api.put(`/subjects/${id}`, data).then((r) => r.data);

export const deleteSubject = (id) =>
  api.delete(`/subjects/${id}`).then((r) => r.data);
