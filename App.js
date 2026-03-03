const { useState, useEffect, createContext, useContext } = React;

// Auth Context
const AuthContext = createContext();

function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));

  const login = async (username, password) => {
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await response.json();
      
      if (response.ok) {
        localStorage.setItem('token', data.token);
        setToken(data.token);
        setUser(data.user);
        return { success: true, role: data.user.role };
      }
      return { success: false, message: data.message };
    } catch (error) {
      console.error('Login error:', error);
      return { success: false, message: 'Login failed' };
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// Login Component
function Login({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useContext(AuthContext);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    const result = await login(username, password);
    
    if (result.success) {
      onLogin(result.role);
    } else {
      setError(result.message);
    }
    setLoading(false);
  };

  return (
    <div className="login-container">
      <form onSubmit={handleSubmit} className="login-form">
        <h2>📚 Attendance System</h2>
        <p className="subtitle">Login to your account</p>
        
        {error && <div className="error-message">{error}</div>}
        
        <div className="form-group">
          <label>Username</label>
          <input
            type="text"
            placeholder="Enter username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
        </div>
        
        <div className="form-group">
          <label>Password</label>
          <input
            type="password"
            placeholder="Enter password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        
        <button type="submit" disabled={loading} className="login-btn">
          {loading ? 'Logging in...' : 'Login'}
        </button>
        
        <div className="demo-credentials">
          <p><strong>Demo Credentials:</strong></p>
          <p>👨‍🏫 Teacher: teacher1 / teacher123</p>
          <p>👨‍🎓 Student: student1 / student123</p>
          <p>👑 Admin: admin / admin123</p>
        </div>
      </form>
    </div>
  );
}

// Teacher Dashboard
function TeacherDashboard({ onLogout }) {
  const [classes] = useState([
    { id: 'CS101', name: 'CS101 - Programming', code: 'CS101' },
    { id: 'CS102', name: 'CS102 - Data Structures', code: 'CS102' },
    { id: 'CS201', name: 'CS201 - Algorithms', code: 'CS201' }
  ]);
  const [selectedClass, setSelectedClass] = useState(null);
  const [activeSession, setActiveSession] = useState(null);
  const [qrCode, setQrCode] = useState(null);
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(false);
  const { user, logout } = useContext(AuthContext);

  const startSession = async () => {
    if (!selectedClass) {
      alert('Please select a class first');
      return;
    }
    
    setLoading(true);
    try {
      const response = await fetch('/api/attendance/sessions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ 
          classId: selectedClass.id, 
          duration: 5 
        })
      });
      
      const data = await response.json();
      
      if (response.ok) {
        setActiveSession(data.session);
        setQrCode(data.qrCode);
        setAttendance([]);
        
        // Start polling for attendance
        pollAttendance(data.session.id);
      } else {
        alert(data.message || 'Failed to start session');
      }
    } catch (error) {
      console.error('Error:', error);
      alert('Failed to start session');
    } finally {
      setLoading(false);
    }
  };

  const pollAttendance = (sessionId) => {
    const interval = setInterval(async () => {
      try {
        const response = await fetch(`/api/attendance/sessions/${sessionId}/attendance`, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        });
        const data = await response.json();
        if (Array.isArray(data)) {
          setAttendance(data);
        }
      } catch (error) {
        console.error('Polling error:', error);
      }
    }, 3000);

    // Store interval ID to clear later
    window.pollingInterval = interval;
  };

  const closeSession = async () => {
    if (!activeSession) return;
    
    try {
      const response = await fetch(`/api/attendance/sessions/${activeSession.id}/close`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (response.ok) {
        clearInterval(window.pollingInterval);
        setActiveSession(null);
        setQrCode(null);
      }
    } catch (error) {
      console.error('Error closing session:', error);
    }
  };

  return (
    <div className="dashboard">
      <header>
        <div className="header-title">
          <h1>👨‍🏫 Teacher Dashboard</h1>
        </div>
        <div className="user-info">
          <span>Welcome, {user?.full_name || 'Teacher'}</span>
          <button onClick={() => { logout(); onLogout(); }} className="logout-btn">Logout</button>
        </div>
      </header>
      
      <div className="dashboard-content">
        <div className="sidebar">
          <h3>📋 My Classes</h3>
          <ul>
            {classes.map(cls => (
              <li 
                key={cls.id}
                className={selectedClass?.id === cls.id ? 'selected' : ''}
                onClick={() => setSelectedClass(cls)}
              >
                <strong>{cls.name}</strong>
              </li>
            ))}
          </ul>
        </div>

        <div className="main-content">
          {selectedClass ? (
            <>
              <div className="class-header">
                <h2>{selectedClass.name}</h2>
                {!activeSession ? (
                  <button 
                    onClick={startSession} 
                    disabled={loading}
                    className="primary-btn"
                  >
                    {loading ? 'Starting...' : '▶️ Start Session'}
                  </button>
                ) : (
                  <button onClick={closeSession} className="danger-btn">
                    ⏹️ Close Session
                  </button>
                )}
              </div>

              {activeSession && (
                <div className="session-area">
                  <div className="qr-section">
                    <h3>📸 Scan QR Code</h3>
                    <div className="qr-container">
                      {qrCode && <img src={qrCode} alt="QR Code" className="qr-code" />}
                    </div>
                    <p className="expiry-info">
                      ⏰ Expires in 5 minutes
                    </p>
                    <p className="session-id">
                      Session ID: {activeSession.id}
                    </p>
                  </div>

                  <div className="attendance-section">
                    <h3>📊 Live Attendance ({attendance.length} students)</h3>
                    {attendance.length > 0 ? (
                      <table className="attendance-table">
                        <thead>
                          <tr>
                            <th>Student #</th>
                            <th>Name</th>
                            <th>Time</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {attendance.map(record => (
                            <tr key={record.id}>
                              <td>{record.student_number || 'N/A'}</td>
                              <td>{record.full_name}</td>
                              <td>{new Date(record.scan_time).toLocaleTimeString()}</td>
                              <td>
                                <span className="status-badge present">
                                  ✅ Present
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    ) : (
                      <p className="no-data">No attendance records yet. Waiting for students to scan...</p>
                    )}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="no-class-selected">
              <p>Please select a class from the sidebar to start attendance</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Student Dashboard
function StudentDashboard({ onLogout }) {
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [attendanceHistory, setAttendanceHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const { user, logout } = useContext(AuthContext);

  const fetchHistory = async () => {
    try {
      const response = await fetch('/api/attendance/student/history', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      const data = await response.json();
      if (Array.isArray(data)) {
        setAttendanceHistory(data);
      }
    } catch (error) {
      console.error('Error fetching history:', error);
    }
  };

  // Fetch history on load
  useEffect(() => {
    fetchHistory();
  }, []);

  const handleScan = () => {
    setScanning(true);
    setScanResult(null);
    
    // Simulate scanning (in real app, use camera)
    const mockQR = prompt('Enter QR code data (for demo):', '{"sessionId":"demo","token":"demo123"}');
    
    if (mockQR) {
      submitAttendance(mockQR);
    } else {
      setScanning(false);
    }
  };

  const submitAttendance = async (qrData) => {
    setLoading(true);
    try {
      const response = await fetch('/api/attendance/scan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ qrData })
      });
      
      const data = await response.json();
      
      setScanResult({
        success: response.ok,
        message: data.message || (response.ok ? 'Attendance marked!' : 'Failed')
      });
      
      if (response.ok) {
        fetchHistory(); // Refresh history
      }
    } catch (error) {
      setScanResult({
        success: false,
        message: 'Error marking attendance'
      });
    } finally {
      setLoading(false);
      setScanning(false);
    }
  };

  return (
    <div className="dashboard">
      <header>
        <div className="header-title">
          <h1>👨‍🎓 Student Dashboard</h1>
        </div>
        <div className="user-info">
          <span>Welcome, {user?.full_name || 'Student'}</span>
          <button onClick={() => { logout(); onLogout(); }} className="logout-btn">Logout</button>
        </div>
      </header>

      <div className="dashboard-content">
        <div className="student-content">
          <div className="scan-card">
            <h2>📱 Mark Attendance</h2>
            <p>Scan the QR code displayed by your teacher</p>
            
            <button 
              onClick={handleScan} 
              disabled={scanning || loading}
              className="scan-btn"
            >
              {scanning ? '📸 Scanning...' : '📷 Scan QR Code'}
            </button>

            {scanResult && (
              <div className={`scan-result ${scanResult.success ? 'success' : 'error'}`}>
                {scanResult.message}
              </div>
            )}
          </div>

          <div className="history-card">
            <h3>📊 Attendance History</h3>
            {attendanceHistory.length > 0 ? (
              <table className="history-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Subject</th>
                    <th>Time</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {attendanceHistory.map(record => (
                    <tr key={record.id}>
                      <td>{new Date(record.scan_time).toLocaleDateString()}</td>
                      <td>{record.subject_name || 'Unknown'}</td>
                      <td>{new Date(record.scan_time).toLocaleTimeString()}</td>
                      <td>
                        <span className={`status-badge ${record.status}`}>
                          ✅ {record.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="no-data">No attendance records yet</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// Main App Component
function App() {
  const [currentPage, setCurrentPage] = useState('login');
  const [userRole, setUserRole] = useState(null);

  const handleLogin = (role) => {
    setUserRole(role);
    setCurrentPage(role === 'teacher' ? 'teacher' : 
                   role === 'student' ? 'student' : 
                   'teacher'); // Default to teacher for demo
  };

  const handleLogout = () => {
    setUserRole(null);
    setCurrentPage('login');
  };

  return (
    <AuthProvider>
      {currentPage === 'login' && <Login onLogin={handleLogin} />}
      {currentPage === 'teacher' && <TeacherDashboard onLogout={handleLogout} />}
      {currentPage === 'student' && <StudentDashboard onLogout={handleLogout} />}
    </AuthProvider>
  );
}

// Render the app
ReactDOM.render(<App />, document.getElementById('root'));