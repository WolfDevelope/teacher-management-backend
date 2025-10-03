import mongoose from 'mongoose';

const degreeSchema = new mongoose.Schema({
  type: {
    type: String,
    required: true,
    enum: ['Cử nhân', 'Thạc sĩ', 'Tiến sĩ', 'Giáo sư', 'Phó giáo sư']
  },
  school: {
    type: String,
    required: true,
    trim: true
  },
  major: {
    type: String,
    required: true,
    trim: true
  },
  year: {
    type: Number
  },
  isGraduated: {
    type: Boolean,
    default: false
  }
}, { _id: true });

const teacherSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  isDeleted: {
    type: Boolean,
    default: false
  },
  code: {
    type: String,
    required: true,
    unique: true,
    uppercase: true,
    trim: true
  },
  startDate: {
    type: Date,
    default: Date.now
  },
  endDate: {
    type: Date
  },
  teacherPositionsId: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'TeacherPosition'
  }],
  degrees: [degreeSchema]
}, {
  timestamps: true
});

teacherSchema.index({ code: 1 });
teacherSchema.index({ userId: 1 });
teacherSchema.index({ isActive: 1 });
teacherSchema.index({ isDeleted: 1 });
teacherSchema.index({ teacherPositionsId: 1 });

teacherSchema.pre('save', async function(next) {
  if (this.isNew && !this.code) {
    let isUnique = false;
    let code;
    
    while (!isUnique) {
      const randomNum = Math.floor(100000 + Math.random() * 900000);
      code = `GV${randomNum}`;
      
      const existingTeacher = await this.constructor.findOne({ code });
      if (!existingTeacher) {
        isUnique = true;
      }
    }
    
    this.code = code;
  }
  next();
});

teacherSchema.virtual('degreeInfo').get(function() {
  return this.degrees.map(degree => ({
    type: degree.type,
    school: degree.school,
    major: degree.major,
    year: degree.year,
    isGraduated: degree.isGraduated
  }));
});

teacherSchema.pre(/^find/, function(next) {
  this.populate({
    path: 'userId',
    select: 'name email phoneNumber address identity dob role'
  }).populate({
    path: 'teacherPositionsId',
    select: 'name code des isActive'
  });
  next();
});

export default mongoose.model('Teacher', teacherSchema, 'school.teachers');
