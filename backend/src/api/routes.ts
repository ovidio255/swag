import { Router } from 'express';
import authRouter from './auth/routes';
import studentsRouter from './students/routes';
import teachersRouter from './teachers/routes';
import subjectsRouter from './subjects/routes';
import groupsRouter from './groups/routes';
import schedulesRouter from './schedules/routes';
import sessionsRouter from './sessions/routes';
import enrollmentsRouter from './enrollments/routes';
import attendanceRouter from './attendance/routes';
import dashboardRouter from './dashboard/routes';
import usersRouter from './users/routes';
import classroomsRouter from './classrooms/routes';
import careersRouter from './careers/routes';

const router = Router();

router.use('/auth', authRouter);
router.use('/students', studentsRouter);
router.use('/teachers', teachersRouter);
router.use('/subjects', subjectsRouter);
router.use('/groups', groupsRouter);
router.use('/schedules', schedulesRouter);
router.use('/sessions', sessionsRouter);
router.use('/enrollments', enrollmentsRouter);
router.use('/attendance', attendanceRouter);
router.use('/dashboard', dashboardRouter);
router.use('/users', usersRouter);
router.use('/classrooms', classroomsRouter);
router.use('/careers', careersRouter);

export default router;