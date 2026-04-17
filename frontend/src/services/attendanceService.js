import api from "./api";
import { normalizeArray } from "./responseHelper";

export const markAttendance = (data) =>
  api.post("/attendance", data).then((r) => r.data);

// Mark attendance for a session
export const markAttendanceBySession = (data) =>
  api.post("/attendance/session/mark", data).then((r) => r.data);

export const getAttendance = (params = {}) =>
  api.get("/attendance", { params }).then((r) => normalizeArray(r.data));

// Get attendance records for a specific session
export const getAttendanceBySession = (sessionId) =>
  api.get(`/attendance/session/${sessionId}`).then((r) => normalizeArray(r.data));

export const updateAttendance = (id, data) =>
  api.put(`/attendance/${id}`, data).then((r) => r.data);

export const scanQRCode = (token) =>
  api.post("/attendance/qr/scan", { token }).then((r) => r.data);

export const streamQR = (groupId) =>
  `${api.defaults.baseURL}/attendance/qr/stream/${groupId}`;

export default {
  markAttendance,
  markAttendanceBySession,
  getAttendance,
  getAttendanceBySession,
  updateAttendance,
  scanQRCode,
  streamQR,
};
