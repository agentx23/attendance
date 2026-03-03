const express = require('express');
const router = express.Router();
const QRCode = require('qrcode');
const Attendance = require('./attendance.model');
const { authenticateToken, authorizeRole } = require('./auth');

// Teacher: Create attendance session
router.post('/sessions', authenticateToken, authorizeRole('teacher'), async (req, res) => {
  try {
    const { classId, duration } = req.body;
    
    // For demo, use a default class ID if not provided
    const classIdToUse = classId || 'demo-class-123';
    
    const session = await Attendance.createSession(classIdToUse, req.user.id, duration || 5);
    
    const qrData = JSON.stringify({
      sessionId: session.id,
      token: session.qr_token,
      expiry: session.qr_expiry,
      class: classIdToUse
    });
    
    const qrCode = await QRCode.toDataURL(qrData);
    
    res.json({
      success: true,
      session,
      qrCode
    });
  } catch (error) {
    console.error('Error creating session:', error);
    res.status(500).json({ message: 'Error creating session', error: error.message });
  }
});

// Student: Scan QR and mark attendance
router.post('/scan', authenticateToken, authorizeRole('student'), async (req, res) => {
  try {
    const { qrData } = req.body;
    const parsedData = typeof qrData === 'string' ? JSON.parse(qrData) : qrData;
    
    // Validate QR token
    const session = await Attendance.validateQRToken(parsedData.token);
    if (!session) {
      return res.status(400).json({ message: 'Invalid or expired QR code' });
    }

    // Mark attendance
    const record = await Attendance.markAttendance(session.id, req.user.id);
    
    res.json({
      success: true,
      message: 'Attendance marked successfully',
      record
    });
  } catch (error) {
    console.error('Scan error:', error);
    res.status(400).json({ message: error.message });
  }
});

// Teacher: Get session attendance
router.get('/sessions/:sessionId/attendance', authenticateToken, async (req, res) => {
  try {
    const attendance = await Attendance.getSessionAttendance(req.params.sessionId);
    res.json(attendance);
  } catch (error) {
    console.error('Error fetching attendance:', error);
    res.status(500).json({ message: 'Error fetching attendance' });
  }
});

// Teacher: Close session
router.put('/sessions/:sessionId/close', authenticateToken, authorizeRole('teacher'), async (req, res) => {
  try {
    const session = await Attendance.closeSession(req.params.sessionId);
    res.json({
      success: true,
      message: 'Session closed',
      session
    });
  } catch (error) {
    console.error('Error closing session:', error);
    res.status(500).json({ message: 'Error closing session' });
  }
});

// Student: Get attendance history
router.get('/student/history', authenticateToken, authorizeRole('student'), async (req, res) => {
  try {
    const [rows] = await req.app.locals.db.promise().query(
      `SELECT 
         ar.*,
         c.subject_name,
         c.subject_code,
         asession.session_date
       FROM attendance_records ar
       JOIN attendance_sessions asession ON ar.session_id = asession.id
       JOIN classes c ON asession.class_id = c.id
       WHERE ar.student_id = ?
       ORDER BY ar.scan_time DESC`,
      [req.user.id]
    );
    res.json(rows);
  } catch (error) {
    console.error('Error fetching history:', error);
    res.status(500).json({ message: 'Error fetching history' });
  }
});

module.exports = router;