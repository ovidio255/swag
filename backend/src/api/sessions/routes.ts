import { Router } from 'express';
import * as controller from './controller';
import { checkAuth } from '../../middlewares/checkAuth';
import { checkRole } from '../../middlewares/checkRole';

const router = Router();

// Get all sessions (with optional filters)
router.get('/', checkAuth, controller.getSessions);

// Get today's sessions (scoped to teacher if role=teacher)
router.get('/today', checkAuth, controller.getTodaySessions);

// Get current and next session based on now (teacher/student)
router.get('/current', checkAuth, controller.getCurrentSession);

// Get sessions by specific group
router.get('/group/:groupId', checkAuth, controller.getSessionsByGroup);

// Get sessions by teacher (current user or specific ID)
router.get('/teacher/:teacherId?', checkAuth, controller.getSessionsByTeacher);

// Get specific session by ID
router.get('/:id', checkAuth, controller.getSessionById);

// Create a new session (coordinator or teacher)
router.post('/', checkAuth, checkRole(['coordinator', 'teacher']), controller.createSession);

// Generate sessions from a schedule for a date range (coordinator only)
router.post('/generate', checkAuth, checkRole(['coordinator']), controller.generateSessions);

// Auto-generate sessions for current week (and optionally next week) — coordinator only
router.post('/generate-week', checkAuth, checkRole(['coordinator']), controller.generateWeekSessions);

// Update session (coordinator or teacher)
router.put('/:id', checkAuth, checkRole(['coordinator', 'teacher']), controller.updateSession);

// Update session status (coordinator or teacher)
router.patch('/:id/status', checkAuth, checkRole(['coordinator', 'teacher']), controller.updateSessionStatus);

// Delete session (coordinator only)
router.delete('/:id', checkAuth, checkRole(['coordinator']), controller.deleteSession);

export default router;
