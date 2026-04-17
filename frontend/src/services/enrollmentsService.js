import api from "./api";
import { normalizeArray } from "./responseHelper";

export const getEnrollments = (params = {}) =>
    api.get("/enrollments", { params }).then((r) => normalizeArray(r.data));

export const getEnrollmentById = (id) =>
    api.get(`/enrollments/${id}`).then((r) => r.data);

export const createEnrollment = (data) =>
    api.post("/enrollments", data).then((r) => r.data);

export const updateEnrollmentStatus = (id, status) =>
    api.patch(`/enrollments/${id}/status`, { status }).then((r) => r.data);
