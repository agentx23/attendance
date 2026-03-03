const { promisePool } = require('./database');
const { v4: uuidv4 } = require('uuid');
const crypto = require('crypto');

class Attendance {
  static async createSession(classId, teacherId, durationMinutes = 5) {
    const sessionId = uuidv4();
    const qrToken = crypto.randomBytes(32).toString('hex');
    const expiryTime = new Date(Date.now() + durationMinutes * 60000);

    const [result] = await promisePool.query(
      `INSERT INTO attendance_sessions 
       (id, class_id, teacher_id, session_date, start_time, qr_token, qr_expiry, status) 
       VALUES (?, ?, ?, CURDATE(), NOW(), ?, ?, 'active')`,
      [sessionId, classId, teacherId, qrToken, expiryTime]
    );
    
    const [session] = await promisePool.query(
      'SELECT * FROM attendance_sessions WHERE id = ?',
      [sessionId]
    );
    
    return session[0];
  }

  static async validateQRToken(token) {
    const [rows] = await promisePool.query(
      `SELECT * FROM attendance_sessions 
       WHERE qr_token = ? AND qr_expiry > NOW() AND status = 'active'`,
      [token]
    );
    return rows[0];
  }

  static async markAttendance(sessionId, studentId) {
    // Check if already marked
    const [existing] = await promisePool.query(
      'SELECT * FROM attendance_records WHERE session_id = ? AND student_id = ?',
      [sessionId, studentId]
    );
    
    if (existing.length > 0) {
      throw new Error('Attendance already marked');
    }

    // Check if student is enrolled (simplified - you can add enrollments table later)
    const [enrollment] = await promisePool.query(
      `SELECT * FROM students WHERE user_id = ?`,
      [studentId]
    );
    
    if (enrollment.length === 0) {
      throw new Error('Student not found');
    }

    // Mark attendance
    const recordId = uuidv4();
    await promisePool.query(
      `INSERT INTO attendance_records (id, session_id, student_id, scan_time, status) 
       VALUES (?, ?, ?, NOW(), 'present')`,
      [recordId, sessionId, studentId]
    );
    
    const [record] = await promisePool.query(
      `SELECT ar.*, u.full_name, s.student_number 
       FROM attendance_records ar
       JOIN students s ON ar.student_id = s.user_id
       JOIN users u ON s.user_id = u.id
       WHERE ar.id = ?`,
      [recordId]
    );
    
    return record[0];
  }

  static async getSessionAttendance(sessionId) {
    const [rows] = await promisePool.query(
      `SELECT 
         ar.*,
         u.full_name,
         s.student_number
       FROM attendance_records ar
       JOIN students s ON ar.student_id = s.user_id
       JOIN users u ON s.user_id = u.id
       WHERE ar.session_id = ?
       ORDER BY ar.scan_time`,
      [sessionId]
    );
    return rows;
  }

  static async closeSession(sessionId) {
    await promisePool.query(
      `UPDATE attendance_sessions 
       SET status = 'closed', end_time = NOW()
       WHERE id = ? AND status = 'active'`,
      [sessionId]
    );
    
    const [session] = await promisePool.query(
      'SELECT * FROM attendance_sessions WHERE id = ?',
      [sessionId]
    );
    
    return session[0];
  }
}

module.exports = Attendance;