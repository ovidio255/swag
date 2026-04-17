import { Router } from 'express';
import { getStats } from './controller';
import { checkAuth } from '../../middlewares/checkAuth';
import { checkRole } from '../../middlewares/checkRole';

const router = Router();

router.get('/stats', checkAuth, checkRole(['coordinator']), getStats);

export default router;
