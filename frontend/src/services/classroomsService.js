import api from "./api";
import { normalizeArray } from "./responseHelper";

export const getClassrooms = (params = {}) =>
  api.get("/classrooms", { params }).then((r) => normalizeArray(r.data));

export default {
  getClassrooms,
};
