import api from "./api";

export const getCareers = (params = {}) =>
  api.get("/careers", { params }).then((r) => r.data);

export const getCareerById = (id) =>
  api.get(`/careers/${id}`).then((r) => r.data);

export const createCareer = (data) =>
  api.post("/careers", data).then((r) => r.data);

export const updateCareer = (id, data) =>
  api.patch(`/careers/${id}`, data).then((r) => r.data);

export const deleteCareer = (id) =>
  api.delete(`/careers/${id}`).then((r) => r.data);
