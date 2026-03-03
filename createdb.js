const mysql = require('mysql2');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

// Create connection without database
const connection = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: ''
});

// Create database and tables
connection.connect(async (err) => {
  if (err) {
    console.error('Error connecting to MySQL:', err);
    return;
  }
  
  console.log('Connected to MySQL');
  
  // Create database
  connection.query('CREATE DATABASE IF NOT EXISTS attendance_system', (err) => {
    if (err) console.error('Error creating database:', err);
    else console.log('✅ Database created or already exists');
  });
  
  // Use database
  connection.query('USE attendance_system', (err) => {
    if (err) console.error('Error using database:', err);
  });
  
  // Create users table
  const createUsersTable = `
    CREATE TABLE IF NOT EXISTS users (
      id VARCHAR(36) PRIMARY KEY,
      username VARCHAR(50) UNIQUE NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      full_name VARCHAR(100) NOT NULL,
      role ENUM('admin', 'teacher', 'student') NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `;
  
  connection.query(createUsersTable, (err) => {
    if (err) console.error('Error creating users table:', err);
    else console.log('✅ Users table ready');
  });
  
  // Create students table
  const createStudentsTable = `
    CREATE TABLE IF NOT EXISTS students (
      user_id VARCHAR(36) PRIMARY KEY,
      student_number VARCHAR(20) UNIQUE NOT NULL,
      course VARCHAR(100),
      year_level INT,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `;
  
  connection.query(createStudentsTable, (err) => {
    if (err) console.error('Error creating students table:', err);
    else console.log('✅ Students table ready');
  });
  
  // Create teachers table
  const createTeachersTable = `
    CREATE TABLE IF NOT EXISTS teachers (
      user_id VARCHAR(36) PRIMARY KEY,
      employee_id VARCHAR(20) UNIQUE NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `;
  
  connection.query(createTeachersTable, (err) => {
    if (err) console.error('Error creating teachers table:', err);
    else console.log('✅ Teachers table ready');
  });
  
  // Create classes table
  const createClassesTable = `
    CREATE TABLE IF NOT EXISTS classes (
      id VARCHAR(36) PRIMARY KEY,
      subject_code VARCHAR(20) NOT NULL,
      subject_name VARCHAR(100) NOT NULL,
      teacher_id VARCHAR(36),
      academic_year VARCHAR(20),
      semester VARCHAR(20),
      FOREIGN KEY (teacher_id) REFERENCES teachers(user_id) ON DELETE SET NULL
    )
  `;
  
  connection.query(createClassesTable, (err) => {
    if (err) console.error('Error creating classes table:', err);
    else console.log('✅ Classes table ready');
  });
  
  // Create attendance_sessions table
  const createSessionsTable = `
    CREATE TABLE IF NOT EXISTS attendance_sessions (
      id VARCHAR(36) PRIMARY KEY,
      class_id VARCHAR(36),
      teacher_id VARCHAR(36),
      session_date DATE NOT NULL,
      start_time TIMESTAMP NOT NULL,
      end_time TIMESTAMP NULL,
      qr_token VARCHAR(255) UNIQUE NOT NULL,
      qr_expiry TIMESTAMP NOT NULL,
      status ENUM('active', 'closed') DEFAULT 'active',
      FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
      FOREIGN KEY (teacher_id) REFERENCES teachers(user_id) ON DELETE SET NULL
    )
  `;
  
  connection.query(createSessionsTable, (err) => {
    if (err) console.error('Error creating sessions table:', err);
    else console.log('✅ Attendance sessions table ready');
  });
  
  // Create attendance_records table
  const createRecordsTable = `
    CREATE TABLE IF NOT EXISTS attendance_records (
      id VARCHAR(36) PRIMARY KEY,
      session_id VARCHAR(36),
      student_id VARCHAR(36),
      scan_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      status ENUM('present', 'late', 'absent') DEFAULT 'present',
      UNIQUE KEY unique_attendance (session_id, student_id),
      FOREIGN KEY (session_id) REFERENCES attendance_sessions(id) ON DELETE CASCADE,
      FOREIGN KEY (student_id) REFERENCES students(user_id) ON DELETE CASCADE
    )
  `;
  
  connection.query(createRecordsTable, (err) => {
    if (err) console.error('Error creating records table:', err);
    else console.log('✅ Attendance records table ready');
  });
  
  // Insert sample data after tables are created
  setTimeout(async () => {
    try {
      const hashedPassword = await bcrypt.hash('admin123', 10);
      
      // Check if admin exists
      connection.query('SELECT * FROM users WHERE username = "admin"', async (err, results) => {
        if (results.length === 0) {
          const adminId = uuidv4();
          connection.query(
            'INSERT INTO users (id, username, password_hash, full_name, role) VALUES (?, ?, ?, ?, ?)',
            [adminId, 'admin', hashedPassword, 'System Admin', 'admin'],
            (err) => {
              if (err) console.error('Error inserting admin:', err);
              else console.log('✅ Admin user created');
            }
          );
        }
      });
      
      // Check if teacher exists
      connection.query('SELECT * FROM users WHERE username = "teacher1"', async (err, results) => {
        if (results.length === 0) {
          const teacherId = uuidv4();
          const teacherHash = await bcrypt.hash('teacher123', 10);
          connection.query(
            'INSERT INTO users (id, username, password_hash, full_name, role) VALUES (?, ?, ?, ?, ?)',
            [teacherId, 'teacher1', teacherHash, 'John Teacher', 'teacher'],
            (err) => {
              if (!err) {
                connection.query(
                  'INSERT INTO teachers (user_id, employee_id) VALUES (?, ?)',
                  [teacherId, 'TCH001']
                );
                console.log('✅ Teacher user created');
              }
            }
          );
        }
      });
      
      // Check if student exists
      connection.query('SELECT * FROM users WHERE username = "student1"', async (err, results) => {
        if (results.length === 0) {
          const studentId = uuidv4();
          const studentHash = await bcrypt.hash('student123', 10);
          connection.query(
            'INSERT INTO users (id, username, password_hash, full_name, role) VALUES (?, ?, ?, ?, ?)',
            [studentId, 'student1', studentHash, 'Jane Student', 'student'],
            (err) => {
              if (!err) {
                connection.query(
                  'INSERT INTO students (user_id, student_number, course, year_level) VALUES (?, ?, ?, ?)',
                  [studentId, 'STU001', 'Computer Science', 2]
                );
                console.log('✅ Student user created');
              }
            }
          );
        }
      });
      
    } catch (error) {
      console.error('Error creating sample data:', error);
    }
  }, 2000);
  
  setTimeout(() => {
    console.log('\n🎉 Database setup complete!');
    console.log('You can now run: npm run dev');
    connection.end();
  }, 5000);
});