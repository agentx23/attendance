const { promisePool } = require('./database');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

class User {
  static async create(userData) {
    const { username, password, full_name, role, student_number, course, year_level, employee_id } = userData;
    
    const hashedPassword = await bcrypt.hash(password, 10);
    const userId = uuidv4();

    const connection = await promisePool.getConnection();
    
    try {
      await connection.beginTransaction();

      // Insert into users table
      const [userResult] = await connection.query(
        'INSERT INTO users (id, username, password_hash, full_name, role, created_at) VALUES (?, ?, ?, ?, ?, NOW())',
        [userId, username, hashedPassword, full_name, role]
      );
      
      // Insert into role-specific table
      if (role === 'student') {
        await connection.query(
          'INSERT INTO students (user_id, student_number, course, year_level) VALUES (?, ?, ?, ?)',
          [userId, student_number, course, year_level]
        );
      } else if (role === 'teacher') {
        await connection.query(
          'INSERT INTO teachers (user_id, employee_id) VALUES (?, ?)',
          [userId, employee_id]
        );
      }

      await connection.commit();
      
      const [user] = await connection.query(
        'SELECT id, username, full_name, role FROM users WHERE id = ?',
        [userId]
      );
      
      return user[0];
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  static async findByUsername(username) {
    const [rows] = await promisePool.query(
      'SELECT * FROM users WHERE username = ?',
      [username]
    );
    return rows[0];
  }

  static async findById(id) {
    const [rows] = await promisePool.query(
      'SELECT id, username, full_name, role, created_at FROM users WHERE id = ?',
      [id]
    );
    return rows[0];
  }

  static async validatePassword(user, password) {
    return bcrypt.compare(password, user.password_hash);
  }
}

module.exports = User;