import Teacher from '../models/Teacher.js';
import TeacherPosition from '../models/TeacherPosition.js';
import User from '../models/User.js';

const getTeachers = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    let query = {};
    
    if (req.query.isActive !== undefined) {
      query.isActive = req.query.isActive === 'true';
    }
    if (req.query.search) {
      const searchRegex = new RegExp(req.query.search, 'i');
      const matchingUsers = await User.find({
        $or: [
          { name: searchRegex },
          { email: searchRegex },
          { phoneNumber: searchRegex }
        ]
      }).select('_id');
      
      const userIds = matchingUsers.map(user => user._id);
      query.$or = [
        { code: searchRegex },
        { userId: { $in: userIds } }
      ];
    }
    const allTeachers = await Teacher.find(query)
      .populate('userId', 'name email phoneNumber address identity dob role')
      .populate('teacherPositionsId', 'name code des isActive')
      .sort({ createdAt: -1 })
      .lean();

    const validTeachers = allTeachers.filter(teacher => teacher.userId);

    const total = validTeachers.length;
    const paginatedTeachers = validTeachers.slice(skip, skip + limit);
    
    const formattedTeachers = paginatedTeachers.map(teacher => ({
      _id: teacher._id,
      code: teacher.code,
      user: teacher.userId ? {
        _id: teacher.userId._id,
        name: teacher.userId.name,
        email: teacher.userId.email,
        phoneNumber: teacher.userId.phoneNumber,
        address: teacher.userId.address,
        identity: teacher.userId.identity,
        dob: teacher.userId.dob,
        role: teacher.userId.role
      } : null,
      isActive: teacher.isActive,
      isDeleted: teacher.isDeleted,
      startDate: teacher.startDate,
      endDate: teacher.endDate,
      teacherPositions: teacher.teacherPositionsId ? teacher.teacherPositionsId.map(pos => ({
        _id: pos._id,
        name: pos.name,
        code: pos.code,
        des: pos.des,
        isActive: pos.isActive
      })) : [],
      degrees: teacher.degrees || [],
      createdAt: teacher.createdAt,
      updatedAt: teacher.updatedAt
    }));

    
    const totalPages = Math.ceil(total / limit);
    const hasNextPage = page < totalPages;
    const hasPrevPage = page > 1;

    res.status(200).json({
      success: true,
      data: formattedTeachers,
      pagination: {
        currentPage: page,
        totalPages,
        totalItems: total,
        itemsPerPage: limit,
        hasNextPage,
        hasPrevPage
      }
    });
  } catch (error) {
    console.error('Error fetching teachers:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi khi lấy danh sách giáo viên',
      error: error.message
    });
  }
};

const createTeacher = async (req, res) => {
  try {
    console.log('Create teacher request body:', req.body);
    
    const {
      name,
      email,
      phoneNumber,
      address,
      identity,
      dob,
      password,
      teacherPositionCodes,
      degrees,
      startDate,
      endDate
    } = req.body;

    console.log('Extracted fields:', {
      name, email, password, teacherPositionCodes
    });

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Tên, email và mật khẩu là bắt buộc'
      });
    }

    const existingUser = await User.findOne({ 
      email: email.toLowerCase()
    });
    
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Email đã tồn tại trong hệ thống'
      });
    }

    let teacherPositions = [];
    if (teacherPositionCodes && Array.isArray(teacherPositionCodes) && teacherPositionCodes.length > 0) {
      console.log('Looking for positions with codes:', teacherPositionCodes);
      
      for (const code of teacherPositionCodes) {
        const position = await TeacherPosition.findOne({ 
          code: code.toUpperCase()
        });
        
        if (position) {
          teacherPositions.push(position._id);
        } else {
          console.log('Position not found:', code);
          const allPositions = await TeacherPosition.find({});
          console.log('Available positions:', allPositions.map(p => ({ code: p.code, name: p.name })));
          
          return res.status(400).json({
            success: false,
            message: `Vị trí công tác không tồn tại: ${code}`
          });
        }
      }
    }

    const newUser = new User({
      name,
      email: email.toLowerCase(),
      phoneNumber,
      address,
      identity,
      dob: dob ? new Date(dob) : undefined,
      role: 'TEACHER',
      password
    });

    const savedUser = await newUser.save();

    const generateTeacherCode = () => {
      return Math.floor(Math.random() * 10000000000).toString().padStart(10, '0');
    };

    let teacherCode = generateTeacherCode();
    
    while (await Teacher.findOne({ code: teacherCode })) {
      teacherCode = generateTeacherCode();
    }
    const newTeacher = new Teacher({
      userId: savedUser._id,
      code: teacherCode,
      teacherPositionsId: teacherPositions,
      degrees: degrees && degrees.length > 0 ? degrees.filter(degree => 
        degree.type && degree.school && degree.major
      ) : [],
      startDate: startDate ? new Date(startDate) : new Date(),
      endDate: endDate ? new Date(endDate) : undefined
    });

    const savedTeacher = await newTeacher.save();

    await savedTeacher.populate('userId', 'name email phoneNumber address identity dob role');
    await savedTeacher.populate('teacherPositionsId', 'name code des isActive');

    res.status(201).json({
      success: true,
      message: 'Tạo giáo viên thành công',
      data: {
        _id: savedTeacher._id,
        code: savedTeacher.code,
        user: savedTeacher.userId,
        teacherPositions: savedTeacher.teacherPositionsId,
        degrees: savedTeacher.degrees,
        startDate: savedTeacher.startDate,
        endDate: savedTeacher.endDate,
        isActive: savedTeacher.isActive,
        createdAt: savedTeacher.createdAt
      }
    });
  } catch (error) {
    console.error('Error creating teacher:', error);
    
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      return res.status(400).json({
        success: false,
        message: `${field === 'email' ? 'Email' : 'Mã giáo viên'} đã tồn tại`
      });
    }

    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      console.log('Validation errors:', messages);
      console.log('Full validation error:', error.errors);
      return res.status(400).json({
        success: false,
        message: 'Dữ liệu không hợp lệ',
        errors: messages
      });
    }

    res.status(500).json({
      success: false,
      message: 'Lỗi khi tạo giáo viên',
      error: error.message
    });
  }
};

const getTeacherById = async (req, res) => {
  try {
    const teacher = await Teacher.findById(req.params.id)
      .populate('userId', 'name email phoneNumber address identity dob role')
      .populate('teacherPositionsId', 'name code des isActive');

    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy giáo viên'
      });
    }

    res.status(200).json({
      success: true,
      data: teacher
    });
  } catch (error) {
    console.error('Error fetching teacher:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi khi lấy thông tin giáo viên',
      error: error.message
    });
  }
};

export {
  getTeachers,
  createTeacher,
  getTeacherById
};
