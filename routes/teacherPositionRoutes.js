import express from 'express';
import {
  getTeacherPositions,
  createTeacherPosition,
  getTeacherPositionById
} from '../controllers/teacherPositionController.js';

const router = express.Router();

router.get('/teacher-positions', getTeacherPositions);
router.post('/teacher-positions', createTeacherPosition);
router.get('/teacher-positions/:id', getTeacherPositionById);

export default router;
