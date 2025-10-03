import express from 'express';
import {
  getTeachers,
  createTeacher,
  getTeacherById
} from '../controllers/teacherController.js';

const router = express.Router();

router.get('/teachers', getTeachers);
router.post('/teachers', createTeacher);
router.get('/teachers/:id', getTeacherById);

export default router;
