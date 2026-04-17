import { Router } from 'express';
import { checkAuth } from '../../middlewares/checkAuth';
import { checkRole } from '../../middlewares/checkRole';
import * as ctrl from './controller';

const router = Router();

router.use(checkAuth);

router.post('/', checkRole(['teacher']), ctrl.markAttendance);
router.post('/session/mark', checkRole(['teacher']), ctrl.markAttendanceBySession);
router.get('/', checkRole(['coordinator', 'teacher']), ctrl.getAttendance);
router.get('/session/:sessionId', checkRole(['teacher', 'coordinator']), ctrl.getAttendanceBySession);
router.put('/:id', checkRole(['coordinator', 'teacher']), ctrl.updateAttendance);

// Dynamic QR Attendance Routes
router.get('/qr/stream/:groupId', checkRole(['teacher']), ctrl.streamQR);
router.post('/qr/scan', checkRole(['student']), ctrl.scanQR);

export default router;
