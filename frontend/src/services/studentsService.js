import api from "./api";
import { normalizeArray } from "./responseHelper";

export const createStudent = (student) =>
  api.post("/students", student).then((r) => r.data);

export const getStudents = (params = {}) =>
  api.get("/students", { params }).then((r) => normalizeArray(r.data));

export const getStudentById = (id) =>
  api.get(`/students/${id}`).then((r) => r.data);

export const getStudentByNumber = (studentNumber) =>
  api.get(`/students/student-number/${studentNumber}`).then((r) => r.data);

export const getStudentGroups = (id) =>
  api.get(`/students/${id}/grupos`).then((r) => normalizeArray(r.data));

export const getStudentGroupsByNumber = (studentNumber) =>
  api.get(`/students/student-number/${studentNumber}/grupos`).then((r) => normalizeArray(r.data));

export const getStudentAttendance = (id) =>
  api.get(`/students/${id}/asistencia`).then((r) => normalizeArray(r.data));

export const getStudentAttendanceByNumber = (studentNumber) =>
  api.get(`/students/student-number/${studentNumber}/asistencia`).then((r) => normalizeArray(r.data));

export const getStudentSchedule = (id) =>
  api.get(`/students/${id}/horario`).then((r) => normalizeArray(r.data));

export const getStudentScheduleByNumber = (studentNumber) =>
  api.get(`/students/student-number/${studentNumber}/horario`).then((r) => r.data);

export const updateStudent = (id, data) =>
  api.put(`/students/${id}`, data).then((r) => r.data);

export const deleteStudent = (id) =>
  api.delete(`/students/${id}`).then((r) => r.data);
