import { Router } from 'express';
import { updatePassword } from './controller';
import { checkAuth } from '../../middlewares/checkAuth';

const router = Router();

router.put('/:id/password', checkAuth, updatePassword);

export default router;
