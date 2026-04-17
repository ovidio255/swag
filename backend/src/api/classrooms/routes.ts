import { Router } from 'express';
import { checkAuth } from '../../middlewares/checkAuth';
import * as ctrl from './controller';

const router = Router();

router.use(checkAuth);
router.get('/', ctrl.getClassrooms);

export default router;
