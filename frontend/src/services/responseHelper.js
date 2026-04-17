/**
 * Normaliza las respuestas de la API para siempre devolver un array
 * Maneja diferentes formatos de respuesta del backend
 */
export const normalizeArray = (data, fallback = []) => {
  if (Array.isArray(data)) {
    return data;
  }
  if (data?.data && Array.isArray(data.data)) {
    return data.data;
  }
  if (data?.records && Array.isArray(data.records)) {
    return data.records;
  }
  if (data?.students && Array.isArray(data.students)) {
    return data.students;
  }
  if (data?.groups && Array.isArray(data.groups)) {
    return data.groups;
  }
  if (data?.schedules && Array.isArray(data.schedules)) {
    return data.schedules;
  }
  if (data?.sessions && Array.isArray(data.sessions)) {
    return data.sessions;
  }
  if (data?.items && Array.isArray(data.items)) {
    return data.items;
  }
  return fallback;
};

/**
 * Normaliza una respuesta de objeto único
 */
export const normalizeObject = (data, fallback = null) => {
  if (typeof data === "object" && data !== null && !Array.isArray(data)) {
    return data;
  }
  return fallback;
};
