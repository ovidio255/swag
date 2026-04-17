import { Router } from 'express';
import { checkAuth } from '../../middlewares/checkAuth';
import { checkRole } from '../../middlewares/checkRole';
import * as controller from './controller';

const router = Router();

router.get('/', checkAuth, controller.getCareers);
router.get('/:id', checkAuth, controller.getCareerById);
router.post('/', checkAuth, checkRole(['coordinator']), controller.createCareer);
router.patch('/:id', checkAuth, checkRole(['coordinator']), controller.updateCareer);
router.delete('/:id', checkAuth, checkRole(['coordinator']), controller.deleteCareer);

export default router;
