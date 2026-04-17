import api from './api';
import { normalizeArray } from './responseHelper';

export const sessionsService = {
    // Get all sessions with optional filters
    getSessions: async (filters = {}) => {
        const params = new URLSearchParams();
        if (filters.groupId) params.append('groupId', filters.groupId);
        if (filters.teacherId) params.append('teacherId', filters.teacherId);
        if (filters.date) params.append('date', filters.date);
        if (filters.status) params.append('status', filters.status);

        const response = await api.get('/sessions', { params });
        return normalizeArray(response.data);
    },

    // Get sessions for a specific group
    getSessionsByGroup: async (groupId) => {
        const response = await api.get(`/sessions/group/${groupId}`);
        return normalizeArray(response.data);
    },

    // Get sessions for a specific teacher
    getSessionsByTeacher: async (teacherId = null) => {
        const url = teacherId ? `/sessions/teacher/${teacherId}` : '/sessions/teacher/';
        const response = await api.get(url);
        return normalizeArray(response.data);
    },

    // Get a specific session by ID
    getSessionById: async (sessionId) => {
        const response = await api.get(`/sessions/${sessionId}`);
        return response.data;
    },

    // Create a new session
    createSession: async (sessionData) => {
        const response = await api.post('/sessions', sessionData);
        return response.data;
    },

    // Update a session
    updateSession: async (sessionId, sessionData) => {
        const response = await api.put(`/sessions/${sessionId}`, sessionData);
        return response.data;
    },

    // Update session status
    updateSessionStatus: async (sessionId, status) => {
        const response = await api.patch(`/sessions/${sessionId}/status`, { status });
        return response.data;
    },

    // Delete a session
    deleteSession: async (sessionId) => {
        const response = await api.delete(`/sessions/${sessionId}`);
        return response.data;
    },

    // Generate sessions from a schedule for a date range
    generateSessions: async (scheduleId, startDate, endDate) => {
        const response = await api.post('/sessions/generate', { scheduleId, startDate, endDate });
        return response.data;
    },

    // Get today's sessions (backend scopes to teacher if role=teacher)
    getTodaySessions: async () => {
        const response = await api.get('/sessions/today');
        return normalizeArray(response.data);
    },

    // Get current and next session according to current time and role
    getCurrentSession: async () => {
        const response = await api.get('/sessions/current');
        return response.data;
    },
};

export default sessionsService;
