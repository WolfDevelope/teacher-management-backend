import TeacherPosition from '../models/TeacherPosition.js';

const getTeacherPositions = async (req, res) => {
  try {
    const positions = await TeacherPosition.find({})
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: positions.length,
      data: positions
    });
  } catch (error) {
    console.error('Error fetching teacher positions:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi khi lấy danh sách vị trí công tác',
      error: error.message
    });
  }
};

const createTeacherPosition = async (req, res) => {
  try {
    const { code, name, des, isActive } = req.body;
    if (!code || !name) {
      return res.status(400).json({
        success: false,
        message: 'Mã và tên vị trí công tác là bắt buộc'
      });
    }

    const existingPosition = await TeacherPosition.findOne({ 
      code: code.toUpperCase()
    });
    
    if (existingPosition) {
      return res.status(400).json({
        success: false,
        message: 'Mã vị trí công tác đã tồn tại'
      });
    }

    const newPosition = new TeacherPosition({
      code: code.toUpperCase(),
      name,
      des,
      isActive: isActive !== undefined ? isActive : true
    });

    const savedPosition = await newPosition.save();

    res.status(201).json({
      success: true,
      message: 'Tạo vị trí công tác thành công',
      data: savedPosition
    });
  } catch (error) {
    console.error('Error creating teacher position:', error);
    
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'Mã vị trí công tác đã tồn tại'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Lỗi khi tạo vị trí công tác',
      error: error.message
    });
  }
};

const getTeacherPositionById = async (req, res) => {
  try {
    const position = await TeacherPosition.findById(req.params.id);

    if (!position) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy vị trí công tác'
      });
    }

    res.status(200).json({
      success: true,
      data: position
    });
  } catch (error) {
    console.error('Error fetching teacher position:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi khi lấy thông tin vị trí công tác',
      error: error.message
    });
  }
};

export {
  getTeacherPositions,
  createTeacherPosition,
  getTeacherPositionById
};
