import mongoose from 'mongoose';

const teacherPositionSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  code: {
    type: String,
    required: true,
    unique: true,
    uppercase: true,
    trim: true
  },
  des: {
    type: String,
    trim: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  isDeleted: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

teacherPositionSchema.index({ code: 1 });
teacherPositionSchema.index({ isActive: 1 });
teacherPositionSchema.index({ isDeleted: 1 });

export default mongoose.model('TeacherPosition', teacherPositionSchema, 'school.teacherpositions');
