-- Users table
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    role VARCHAR(20) CHECK (role IN ('admin', 'teacher', 'student')) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Students table
CREATE TABLE IF NOT EXISTS students (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    student_number VARCHAR(20) UNIQUE NOT NULL,
    course VARCHAR(100),
    year_level INTEGER
);

-- Teachers table
CREATE TABLE IF NOT EXISTS teachers (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    employee_id VARCHAR(20) UNIQUE NOT NULL
);

-- Classes table
CREATE TABLE IF NOT EXISTS classes (
    id UUID PRIMARY KEY,
    subject_code VARCHAR(20) NOT NULL,
    subject_name VARCHAR(100) NOT NULL,
    teacher_id UUID REFERENCES teachers(user_id) ON DELETE SET NULL,
    academic_year VARCHAR(20),
    semester VARCHAR(20)
);

-- Attendance sessions table
CREATE TABLE IF NOT EXISTS attendance_sessions (
    id UUID PRIMARY KEY,
    class_id UUID REFERENCES classes(id) ON DELETE CASCADE,
    teacher_id UUID REFERENCES teachers(user_id) ON DELETE SET NULL,
    session_date DATE NOT NULL,
    start_time TIMESTAMP NOT NULL,
    end_time TIMESTAMP,
    qr_token VARCHAR(255) UNIQUE NOT NULL,
    qr_expiry TIMESTAMP NOT NULL,
    status VARCHAR(20) CHECK (status IN ('active', 'closed')) DEFAULT 'active'
);

-- Attendance records table
CREATE TABLE IF NOT EXISTS attendance_records (
    id UUID PRIMARY KEY,
    session_id UUID REFERENCES attendance_sessions(id) ON DELETE CASCADE,
    student_id UUID REFERENCES students(user_id) ON DELETE CASCADE,
    scan_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(20) CHECK (status IN ('present', 'late', 'absent')) DEFAULT 'present',
    UNIQUE(session_id, student_id)
);

-- Insert sample data
INSERT INTO users (id, username, password_hash, full_name, role) VALUES 
('11111111-1111-1111-1111-111111111111', 'admin', '$2b$10$YourHashedPasswordHere', 'System Admin', 'admin'),
('22222222-2222-2222-2222-222222222222', 'teacher1', '$2b$10$YourHashedPasswordHere', 'John Teacher', 'teacher'),
('33333333-3333-3333-3333-333333333333', 'student1', '$2b$10$YourHashedPasswordHere', 'Jane Student', 'student');