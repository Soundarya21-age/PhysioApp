
import React, { useState, useEffect, useRef, useCallback } from 'react';
import  APIBASEURL  from './config';
import './App.css';

// Exercise data (UNCHANGED)
const EXERCISES = [
  {
    id: 1,
    name: 'Squat',
    code: 'squat',
    description: 'Lower body strength exercise targeting quads and glutes',
    duration: '5-10 minutes',
    instructions: {
      starting: 'Stand with feet shoulder-width apart, toes slightly pointed outward',
      steps: [
        'Keep your chest up and core engaged',
        'Lower your body by bending knees and hips',
        'Go down until thighs are parallel to ground',
        'Push through heels to return to starting position'
      ],
      keyPoints: ['Keep knees aligned with toes', 'Maintain neutral spine', "Don't let knees go past toes"],
      commonMistakes: ['Rounding the back', 'Knees caving inward', 'Rising onto toes']
    }
  },
  {
    id: 2,
    name: 'Shoulder Abduction',
    code: 'abduction',
    description: 'Upper body exercise for shoulder mobility and strength',
    duration: '3-5 minutes',
    instructions: {
      starting: 'Stand with arms at sides, palms facing inward',
      steps: [
        'Raise arms out to sides until parallel with ground',
        'Hold briefly at top position',
        'Lower slowly back to starting position'
      ],
      keyPoints: ['Move slowly and controlled', 'Keep shoulders down and back', 'Maintain upright posture'],
      commonMistakes: ['Raising shoulders toward ears', 'Swinging arms with momentum', 'Leaning to one side']
    }
  },
  {
    id: 3,
    name: 'Elbow Flexion',
    code: 'elbow',
    description: 'Arm rehabilitation exercise targeting elbow joint mobility',
    duration: '2-5 minutes',
    instructions: {
      starting: 'Stand with arms at your sides',
      steps: [
        'Bend your elbow, bringing hand toward shoulder',
        'Hold at the top for a moment',
        'Lower slowly back to starting position'
      ],
      keyPoints: ['Move in a controlled manner', 'Keep elbow close to your body', 'Use full range of motion'],
      commonMistakes: ['Moving too quickly', 'Using momentum to lift', 'Not completing full range']
    }
  },
  {
    id: 4,
    name: 'Hip Flexion',
    code: 'hipflex',
    description: 'Improves hip mobility and strengthens the lower body',
    duration: '3-7 minutes',
    instructions: {
      starting: 'Stand next to a wall or chair for support',
      steps: [
        'Lift your knee toward your chest (flex the hip)',
        'Hold at the top position',
        'Lower slowly back to starting position'
      ],
      keyPoints: ['Keep torso upright', 'Use controlled lifting motion', 'Avoid leaning backward'],
      commonMistakes: ['Leaning back to compensate', 'Raising the entire leg using momentum', 'Bending at waist']
    }
  },
  {
    id: 5,
    name: 'Wrist Extension',
    code: 'wristext',
    description: 'Rehabilitation and flexibility exercise focusing on wrist extension',
    duration: '2-5 minutes',
    instructions: {
      starting: 'Sit or stand with forearm supported, palm facing down',
      steps: [
        'Hold a light weight or resistance band',
        'Lift the back of your hand upward',
        'Hold at the top position',
        'Lower slowly back to starting position'
      ],
      keyPoints: ['Only the wrist should move', 'Use controlled, slow movements', 'Avoid pain throughout'],
      commonMistakes: ['Lifting the elbow to assist', 'Using too heavy of a weight', 'Rushing through']
    }
  }
];

function App() {
  // UI State (UNCHANGED)
  const [currentView, setCurrentView] = useState('home');
  const [userType, setUserType] = useState(null);
  const [, setIsLoggedIn] = useState(false);
  const [loginData, setLoginData] = useState({ email: '', password: '' });
  const [registerData, setRegisterData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [showRegister, setShowRegister] = useState(false);
  const [selectedExercise, setSelectedExercise] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);

  // --- MODIFIED: User Management ---
  // Data now comes from API, not localStorage
  const [registeredUsers, setRegisteredUsers] = useState([]);

  // --- MODIFIED: Doctor Feedback ---
  // Data now comes from API, not localStorage
  const [doctorFeedback, setDoctorFeedback] = useState([]);

  const [selectedPatient, setSelectedPatient] = useState(null);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');

  // Video Streaming (UNCHANGED)
  const [activeSession, setActiveSession] = useState(null);
  const [sessionStats, setSessionStats] = useState({
    repCount: 0,
    phase: 'ready',
    feedback: '',
    lastScore: 0,
    avgScore: 0
  });
  const [isSessionActive, setIsSessionActive] = useState(false);
  const statsIntervalRef = useRef(null);

  // --- MODIFIED: Session History ---
  // This state will now hold ALL history, fetched from the DB
  const [sessionHistory, setSessionHistory] = useState([]);

  // --- NEW: Function to fetch all data from DB ---
  const fetchData = useCallback(async () => {
    try {
      // Fetch users
      const usersRes = await fetch(`${APIBASEURL}/api/users`);
      if (!usersRes.ok) throw new Error('Failed to fetch users');
      const usersData = await usersRes.json();
      setRegisteredUsers(usersData);

      // Fetch all history
      const historyRes = await fetch(`${APIBASEURL}/api/history`);
      if (!historyRes.ok) throw new Error('Failed to fetch history');
      const historyData = await historyRes.json();
      setSessionHistory(historyData);

      // Fetch all feedback
      const feedbackRes = await fetch(`${APIBASEURL}/api/feedback`);
      if (!feedbackRes.ok) throw new Error('Failed to fetch feedback');
      const feedbackData = await feedbackRes.json();
      setDoctorFeedback(feedbackData);

      console.log('✅ Data fetched from DB');
    } catch (error) {
      console.error('Error fetching data:', error);
    }
  }, []);

  // --- NEW: Fetch data on initial app load ---
  useEffect(() => {
    fetchData();
  }, [fetchData]);


  // Generate unique session ID (UNCHANGED)
  const generateSessionId = () => {
    const sessionDate = new Date().getTime();
    return `session-${sessionDate}-${Math.random().toString(36).substr(2, 9)}`;
  };

  // SAVE TO LOCALSTATE (REMOVED LOCALSTORAGE)
  // This function is now only used by renderPatientDashboard
  const saveSessionHistory = (summary) => {
    const newSession = {
      id: Date.now(), // Temporary ID for UI
      date: new Date().toISOString(),
      patientEmail: currentUser?.email,
      patientName: currentUser?.name,
      exerciseName: summary.exercise,
      reps: summary.totalReps,
      avgScore: summary.avgScore,
      lastScore: summary.lastScore,
      duration: summary.duration
    };
    
    // Updates local state to match DB, avoids a full re-fetch
    const updated = [newSession, ...sessionHistory];
    setSessionHistory(updated);
    console.log(`✅ Session saved to local state`);
  };

  // Start Exercise Session (UNCHANGED)
  const startExerciseSession = async (exercise) => {
    try {
      console.log('Starting exercise session:', exercise.name, exercise.code);
      const sessionId = generateSessionId();

      const response = await fetch(`${APIBASEURL}/api/start-session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: sessionId,
          exercise: exercise.code
        })
      });

      if (!response.ok) {
        throw new Error(`Failed to start session: ${response.statusText}`);
      }

      const data = await response.json();
      console.log('Session started:', data);

      const videoUrl = data.videoUrl?.startsWith('http')
        ? data.videoUrl
        : `${APIBASEURL}${data.videoUrl}`;

      setActiveSession({
        sessionId: sessionId,
        exercise: exercise,
        videoUrl: videoUrl,
        startTime: new Date()
      });

      setIsSessionActive(true);
      setCurrentView('exercise-session');
      startStatsPolling(sessionId);
    } catch (error) {
      console.error('Error starting exercise session:', error);
      alert('Failed to start exercise session: ' + error.message);
    }
  };

  // Poll for session stats (UNCHANGED)
  const startStatsPolling = (sessionId) => {
    if (statsIntervalRef.current) clearInterval(statsIntervalRef.current);

    statsIntervalRef.current = setInterval(async () => {
      try {
        const response = await fetch(`${APIBASEURL}/api/session-stats/${sessionId}`);
        if (response.ok) {
          const data = await response.json();
          if (data.success) {
            setSessionStats(data.stats);
          }
        }
      } catch (error) {
        console.error('Error fetching stats:', error);
      }
    }, 2000);
  };

  // --- MODIFIED: End Exercise Session ---
  const endExerciseSession = async () => {
    try {
      if (!activeSession) return;

      console.log('Ending session:', activeSession.sessionId);

      if (statsIntervalRef.current) {
        clearInterval(statsIntervalRef.current);
        statsIntervalRef.current = null;
      }

      const response = await fetch(`${APIBASEURL}/api/end-session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: activeSession.sessionId,
          // --- NEW: Send user info to backend for DB save ---
          patientEmail: currentUser?.email,
          patientName: currentUser?.name
        })
      });

      if (response.ok) {
        const data = await response.json();
        console.log('Session ended:', data.summary);

        // --- MODIFIED: Save to local state for UI update ---
        saveSessionHistory(data.summary); 
        // No need to call fetchData(), saveSessionHistory updates UI

        setActiveSession(null);
        setIsSessionActive(false);
        setSessionStats({ repCount: 0, phase: 'ready', feedback: '', lastScore: 0, avgScore: 0 });
        setCurrentView(userType === 'patient' ? 'exercises' : 'patient-dashboard');
      }
    } catch (error) {
      console.error('Error ending session:', error);
      alert('Failed to end session properly. Please try again.');
    }
  };

  // Cleanup on unmount (UNCHANGED)
  useEffect(() => {
    return () => {
      if (statsIntervalRef.current) {
        clearInterval(statsIntervalRef.current);
      }
    };
  }, []);

  // Authentication Handlers
  const handleLogin = (type) => {
    setUserType(type);
    setCurrentView('login');
  };

  // --- MODIFIED: Login Submit ---
  // Your original logic is UNCHANGED
  // It now works on `registeredUsers` state fetched from DB
  const handleLoginSubmit = async (e) => {
    e.preventDefault();

    // Ensure we have latest users from server
    if (!registeredUsers || registeredUsers.length === 0) {
      try {
        await fetchData();
      } catch (err) {
        console.error('Error fetching users before login:', err);
      }
    }

    const byEmail = registeredUsers.find((u) => u.email === loginData.email);
    if (!byEmail) {
      alert('User not registered. Please register first.');
      return;
    }

    if (byEmail.password !== loginData.password) {
      alert('Incorrect password.');
      return;
    }

    if (byEmail.type !== userType) {
      alert(`User registered as ${byEmail.type}. Please select that user type to login.`);
      return;
    }

    // Success
    setIsLoggedIn(true);
    setCurrentUser(byEmail);
    setCurrentView(userType === 'patient' ? 'patient-dashboard' : 'doctor-dashboard');
  };

  // --- MODIFIED: Register Submit ---
  const handleRegisterSubmit = async (e) => {
    e.preventDefault();

    if (registerData.password !== registerData.confirmPassword) {
      alert('Passwords do not match!');
      return;
    }

    const existingUser = registeredUsers.find((u) => u.email === registerData.email);
    if (existingUser) {
      alert('User with this email already exists!');
      return;
    }

    const newUser = {
      id: Date.now(), // Temp ID
      name: registerData.name,
      email: registerData.email,
      password: registerData.password,
      type: userType,
      registeredAt: new Date().toISOString()
    };

    // --- NEW: Post to DB ---
    try {
      const response = await fetch(`${APIBASEURL}/api/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newUser)
      });

      if (response.ok) {
        // --- Your original logic ---
        const updated = [...registeredUsers, newUser];
        setRegisteredUsers(updated);

        setIsLoggedIn(true);
        setCurrentUser(newUser);
        setCurrentView(userType === 'patient' ? 'patient-dashboard' : 'doctor-dashboard');
        // --------------------------
      } else {
        // Try to show server-provided error message
        try {
          const err = await response.json();
          alert(err.error || 'Registration failed on server. Please try again.');
        } catch (e) {
          alert('Registration failed on server. Please try again.');
        }
      }
    } catch (error) {
      console.error('Registration error:', error);
    }
  };

  // Handle Start Exercise (UNCHANGED)
  const handleStartExercise = (exercise) => {
    setSelectedExercise(exercise);
    setCurrentView('exercise-detail');
  };

  // Password Strength Checker (NEW)
  const calculatePasswordStrength = (password) => {
    let strength = 0;
    let feedback = [];

    if (!password) return { strength: 0, feedback: [], level: 'none' };

    // Length checks
    if (password.length >= 8) strength += 1;
    if (password.length >= 12) strength += 1;
    if (password.length < 8) feedback.push('At least 8 characters');

    // Character type checks
    if (/[a-z]/.test(password)) strength += 1;
    else feedback.push('Add lowercase letters');

    if (/[A-Z]/.test(password)) strength += 1;
    else feedback.push('Add uppercase letters');

    if (/[0-9]/.test(password)) strength += 1;
    else feedback.push('Add numbers');

    if (/[^A-Za-z0-9]/.test(password)) strength += 1;
    else feedback.push('Add special characters');

    const levels = {
      0: 'none',
      1: 'weak',
      2: 'weak',
      3: 'fair',
      4: 'good',
      5: 'strong',
      6: 'very-strong'
    };

    return {
      strength: Math.min(strength, 6),
      feedback: feedback.slice(0, 2),
      level: levels[Math.min(strength, 6)]
    };
  };

  const passwordStrength = calculatePasswordStrength(registerData.password);

  // Handle Logout (UNCHANGED)
  const handleLogout = () => {
    if (isSessionActive && activeSession) {
      endExerciseSession();
    }
    setIsLoggedIn(false);
    setCurrentUser(null);
    setUserType(null);
    setCurrentView('home');
    setLoginData({ email: '', password: '' });
    setRegisterData({ name: '', email: '', password: '', confirmPassword: '' });
    setShowRegister(false);
  };

  // ============================================
  // RENDER FUNCTIONS (UNCHANGED UI)
  // ============================================

  const renderHome = () => (
    <div className="home-container">
      <header className="header">
        <div className="header-content">
          <div className="logo">
            <h1>Smart Physiotherapy Assistant</h1>
          </div>
          <button className="login-btn" onClick={() => setCurrentView('user-type-selection')}>
            Login
          </button>
        </div>
      </header>

      <main className="hero-section">
        <div className="hero-content">
          <h2 className="hero-title">Your Journey to Recovery Starts Here</h2>
          <p className="hero-subtitle">
            Experience personalized physiotherapy with AI-powered guidance, real-time feedback,
            and comprehensive progress tracking.
          </p>

          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon">🎯</div>
              <h3>Personalized Exercises</h3>
              <p>Tailored rehabilitation programs designed for your specific needs and progress level.</p>
            </div>

            <div className="feature-card">
              <div className="feature-icon">📊</div>
              <h3>Progress Tracking</h3>
              <p>Monitor your improvement with detailed analytics and visual progress reports.</p>
            </div>

            <div className="feature-card">
              <div className="feature-icon">👨‍⚕️</div>
              <h3>Expert Guidance</h3>
              <p>Connect with healthcare professionals and get real-time feedback on your exercises.</p>
            </div>

            <div className="feature-card">
              <div className="feature-icon">🤖</div>
              <h3>Smart Feedback</h3>
              <p>AI-powered form correction and personalized recommendations for optimal results.</p>
            </div>
          </div>

          <div className="cta-section">
            <button className="cta-button" onClick={() => setCurrentView('user-type-selection')}>
              Start Your Recovery Journey
            </button>
            <p className="cta-subtitle">Join thousands of patients achieving their rehabilitation goals</p>
          </div>
        </div>
      </main>
    </div>
  );

  const renderUserTypeSelection = () => (
    <div className="auth-container">
      <div className="auth-card">
        <h2>Choose Your Role</h2>
        <p>Select how you'd like to access the platform</p>

        <div className="user-type-buttons">
          <button className="user-type-btn patient-btn" onClick={() => handleLogin('patient')}>
            <div className="btn-icon">👤</div>
            <div className="btn-content">
              <h3>Patient</h3>
              <p>Access your exercises and track progress</p>
            </div>
          </button>

          <button className="user-type-btn doctor-btn" onClick={() => handleLogin('doctor')}>
            <div className="btn-icon">👨‍⚕️</div>
            <div className="btn-content">
              <h3>Doctor</h3>
              <p>Monitor patients and manage treatments</p>
            </div>
          </button>
        </div>

        <button className="back-btn" onClick={() => setCurrentView('home')}>
          Back to Home
        </button>
      </div>
    </div>
  );

  const renderLogin = () => (
    <div className="auth-container">
      <div className="auth-card">
        {!showRegister ? (
          <>
            <h2>Login as {userType === 'patient' ? 'Patient' : 'Doctor'}</h2>
            <form onSubmit={handleLoginSubmit}>
              <div className="form-group">
                <label>Email Address</label>
                <input
                  type="email"
                  value={loginData.email}
                  onChange={(e) => setLoginData({ ...loginData, email: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label>Password</label>
                <input
                  type="password"
                  value={loginData.password}
                  onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                  required
                />
              </div>

              <button type="submit" className="submit-btn">
                Login
              </button>
            </form>

            <p className="auth-switch">
              Don't have an account?{' '}
              <button onClick={() => setShowRegister(true)} className="link-btn">
                Register here
              </button>
            </p>
          </>
        ) : (
          <>
            <h2>Register as {userType === 'patient' ? 'Patient' : 'Doctor'}</h2>
            <form onSubmit={handleRegisterSubmit}>
              <div className="form-group">
                <label>Full Name</label>
                <input
                  type="text"
                  value={registerData.name}
                  onChange={(e) => setRegisterData({ ...registerData, name: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label>Email Address</label>
                <input
                  type="email"
                  value={registerData.email}
                  onChange={(e) => setRegisterData({ ...registerData, email: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label>Password</label>
                <input
                  type="password"
                  value={registerData.password}
                  onChange={(e) => setRegisterData({ ...registerData, password: e.target.value })}
                  required
                />
                {registerData.password && (
                  <div className="password-strength-container">
                    <div className="strength-bar">
                      <div
                        className={`strength-fill strength-${passwordStrength.level}`}
                        style={{ width: `${(passwordStrength.strength / 6) * 100}%` }}
                      />
                    </div>
                    <span className={`strength-text strength-${passwordStrength.level}`}>
                      {passwordStrength.level === 'none'
                        ? 'Enter password'
                        : passwordStrength.level === 'weak'
                        ? '❌ Weak'
                        : passwordStrength.level === 'fair'
                        ? '⚠️ Fair'
                        : passwordStrength.level === 'good'
                        ? '✓ Good'
                        : passwordStrength.level === 'strong'
                        ? '✓ Strong'
                        : '✓✓ Very Strong'}
                    </span>
                    {passwordStrength.feedback.length > 0 && (
                      <div className="strength-feedback">
                        {passwordStrength.feedback.map((tip, i) => (
                          <div key={i} className="feedback-tip">• {tip}</div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="form-group">
                <label>Confirm Password</label>
                <input
                  type="password"
                  value={registerData.confirmPassword}
                  onChange={(e) => setRegisterData({ ...registerData, confirmPassword: e.target.value })}
                  required
                />
              </div>

              <button type="submit" className="submit-btn">
                Register
              </button>
            </form>

            <p className="auth-switch">
              Already have an account?{' '}
              <button onClick={() => setShowRegister(false)} className="link-btn">
                Login here
              </button>
            </p>
          </>
        )}

        <button className="back-btn" onClick={() => setCurrentView('user-type-selection')}>
          Back
        </button>
      </div>
    </div>
  );

 // --- MODIFIED: renderPatientDashboard ---
 // Logic is the same, but it reads from `sessionHistory` state
 // instead of localStorage
const renderPatientDashboard = () => {
  // --- MODIFIED: Filter the global history state for the current user ---
  const patientHistory = sessionHistory.filter(s => s.patientEmail === currentUser?.email);

  // --- Your original logic (UNCHANGED) ---
  const thisWeekSessions = patientHistory.filter(s => {
    const sessionDate = new Date(s.date);
    const today = new Date();
    const diffTime = Math.abs(today - sessionDate);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays <= 7;
  }).length;

  const avgScore = patientHistory.length > 0
    ? (patientHistory.reduce((sum, s) => sum + s.avgScore, 0) / patientHistory.length).toFixed(1)
    : 0;

  return (
    <div className="dashboard-container">
      <nav className="sidebar">
        <div className="sidebar-header">
          <h3>🏥 Physio Assistant</h3>
        </div>
        <ul className="nav-menu">
          <li className="active">
            <button onClick={() => setCurrentView('patient-dashboard')}>📊 Dashboard</button>
          </li>
          <li>
            <button onClick={() => setCurrentView('exercises')}>💪 Exercises</button>
          </li>
          <li>
            <button onClick={() => setCurrentView('progress')}>📈 Progress</button>
          </li>
        </ul>
        <div className="sidebar-footer">
          <button onClick={handleLogout} className="logout-btn">🚪 Logout</button>
        </div>
      </nav>

      <main className="main-content">
        <header className="dashboard-header">
          <h1>Welcome back, {currentUser?.name}! 👋</h1>
          <p>Ready to continue your recovery journey?</p>
        </header>

        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon">🔥</div>
            <div className="stat-content">
              <h3>{thisWeekSessions}</h3>
              <p>This Week</p>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">✅</div>
            <div className="stat-content">
              <h3>{patientHistory.length}</h3>
              <p>Total Sessions</p>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">🎯</div>
            <div className="stat-content">
              <h3>{avgScore}%</h3>
              <p>Avg Score</p>
            </div>
          </div>
        </div>

        <div className="recent-exercises">
          <h2>Your Exercise Program</h2>
          <div className="exercise-grid">
            {EXERCISES.map((exercise) => (
              <div key={exercise.id} className="exercise-card">
                <h3>{exercise.name}</h3>
                <p>{exercise.description}</p>
                <div className="exercise-meta">
                  <span className="duration">⏱️ {exercise.duration}</span>
                </div>
                <button className="start-exercise-btn" onClick={() => handleStartExercise(exercise)}>
                  Start Exercise
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="session-history-list">
          <h2>📊 Your Session History</h2>
          {patientHistory.length === 0 ? (
            <p style={{textAlign: 'center', color: 'var(--color-text-secondary)', padding: 'var(--space-20)'}}>
              You have no recorded sessions yet. Start your exercises to see progress here!
            </p>
          ) : (
            <table className="session-table">
              <thead>
                <tr>
                  <th style={{width: '25%'}}>Date</th>
                  <th style={{width: '25%'}}>Exercise</th>
                  <th style={{width: '15%'}}>Reps</th>
                  <th style={{width: '20%'}}>Avg Score</th>
                  <th style={{width: '15%'}}>Duration (s)</th>
                </tr>
              </thead>
              <tbody>
                {/* --- MODIFIED: Use patientHistory state --- */}
                {patientHistory.slice(0).reverse().map((session) => (
                  <tr key={session.id}>
                    <td>{new Date(session.date).toLocaleString()}</td>
                    <td>{session.exerciseName}</td>
                    <td style={{textAlign: 'center', fontWeight: '500'}}>{session.reps}</td>
                    <td style={{textAlign: 'center', fontWeight: '500', color: session.avgScore >= 70 ? 'var(--color-success)' : session.avgScore >= 50 ? 'var(--color-warning)' : 'var(--color-error)'}}>
                      {session.avgScore.toFixed(1)}%
                    </td>
                    <td style={{textAlign: 'center', color: 'var(--color-text-secondary)'}}>{session.duration.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  );
};

  // --- MODIFIED: renderDoctorDashboard ---
  const renderDoctorDashboard = () => {
    // --- MODIFIED: Use state variables ---
    const patients = registeredUsers.filter((u) => u.type === 'patient');
    const allHistory = sessionHistory; 
    // ------------------------------------
    
    // --- Your original logic (UNCHANGED) ---
    const activePatients = patients.length;

    const sessionsThisWeek = allHistory.filter((session) => {
      const sessionDate = new Date(session.date);
      const today = new Date();
      const diffTime = Math.abs(today - sessionDate);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays <= 7;
    }).length;

    const averageCompliance = allHistory.length > 0
      ? (allHistory.reduce((sum, s) => sum + s.avgScore, 0) / allHistory.length).toFixed(1)
      : 0;

    return (
      <div className="dashboard-container">
        <nav className="sidebar">
          <div className="sidebar-header">
            <h3>🏥 Physio Assistant</h3>
          </div>
          <ul className="nav-menu">
            <li className={currentView === 'doctor-dashboard' ? 'active' : ''}>
              <button onClick={() => setCurrentView('doctor-dashboard')}>📊 Dashboard</button>
            </li>
            <li className={currentView === 'patients' ? 'active' : ''}>
              <button onClick={() => setCurrentView('patients')}>👥 Patients</button>
            </li>
          </ul>
          <div className="sidebar-footer">
            <button onClick={handleLogout} className="logout-btn">
              🚪 Logout
            </button>
          </div>
        </nav>

        <main className="main-content">
          <header className="dashboard-header">
            <h1>Doctor Dashboard</h1>
            <p>Monitor your patients progress and manage treatments</p>
          </header>

          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon">👥</div>
              <div className="stat-content">
                <h3>{activePatients}</h3>
                <p>Active Patients</p>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon">📊</div>
              <div className="stat-content">
                <h3>{averageCompliance}%</h3>
                <p>Avg. Compliance</p>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon">📅</div>
              <div className="stat-content">
                <h3>{sessionsThisWeek}</h3>
                <p>Sessions This Week</p>
              </div>
            </div>
          </div>

          <h2 style={{ marginTop: '30px', marginBottom: '15px' }}>Recent Patient Activity</h2>

          {allHistory.length === 0 ? (
            <div style={{ padding: '20px', textAlign: 'center', backgroundColor: '#f5f5f5', borderRadius: '5px', color: '#999' }}>
              <p>No patient activity yet. Patients need to complete sessions.</p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid #333', backgroundColor: '#f9f9f9' }}>
                    <th style={{ padding: '12px', textAlign: 'left', fontWeight: 'bold' }}>Patient Name</th>
                    <th style={{ padding: '12px', textAlign: 'left', fontWeight: 'bold' }}>Exercise</th>
                    <th style={{ padding: '12px', textAlign: 'left', fontWeight: 'bold' }}>Reps</th>
                    <th style={{ padding: '12px', textAlign: 'left', fontWeight: 'bold' }}>Score</th>
                    <th style={{ padding: '12px', textAlign: 'left', fontWeight: 'bold' }}>Date & Time</th>
                  </tr>
                </thead>
                <tbody>
                  {allHistory.slice(0, 20).map((session, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid #eee' }}>
                      <td style={{ padding: '12px' }}>{session.patientName}</td>
                      <td style={{ padding: '12px' }}>{session.exerciseName}</td>
                      <td style={{ padding: '12px' }}>{session.reps}</td>
                      <td style={{ padding: '12px' }}>{session.avgScore.toFixed(1)}/100</td>
                      <td style={{ padding: '12px' }}>
                        {new Date(session.date).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </main>
      </div>
    );
  };

  const renderExercises = () => (
    <div className="dashboard-container">
      <nav className="sidebar">
        <div className="sidebar-header">
          <h3>🏥 Physio Assistant</h3>
        </div>
        <ul className="nav-menu">
          <li>
            <button onClick={() => setCurrentView('patient-dashboard')}>📊 Dashboard</button>
          </li>
          <li className="active">
            <button onClick={() => setCurrentView('exercises')}>💪 Exercises</button>
          </li>
          <li>
            <button onClick={() => setCurrentView('progress')}>📈 Progress</button>
          </li>
        </ul>
        <div className="sidebar-footer">
          <button onClick={handleLogout} className="logout-btn">
            🚪 Logout
          </button>
        </div>
      </nav>

      <main className="main-content">
        <header className="dashboard-header">
          <h1>Exercise Library</h1>
          <p>Complete your prescribed exercises</p>
        </header>

        <div className="exercise-grid">
          {EXERCISES.map((exercise) => (
            <div key={exercise.id} className="exercise-card">
              <h3>{exercise.name}</h3>
              <p>{exercise.description}</p>
              <div className="exercise-meta">
                <span className="duration">⏱️ {exercise.duration}</span>
              </div>
              <button className="start-exercise-btn" onClick={() => handleStartExercise(exercise)}>
                Start Exercise
              </button>
            </div>
          ))}
        </div>
      </main>
    </div>
  );

  const renderExerciseDetail = () => (
    <div className="exercise-detail-container">
      <div className="exercise-detail-card">
        <header className="exercise-header">
          <button className="back-btn" onClick={() => setCurrentView(userType === 'patient' ? 'exercises' : 'patient-dashboard')}>
            Back
          </button>
          <h1>{selectedExercise?.name}</h1>
          <p>{selectedExercise?.description}</p>
        </header>

        <div className="exercise-content">
          <div className="exercise-section">
            <h3>Starting Position</h3>
            <p>{selectedExercise?.instructions.starting}</p>
          </div>

          <div className="exercise-section">
            <h3>Steps</h3>
            <ol>
              {selectedExercise?.instructions.steps.map((step, index) => (
                <li key={index}>{step}</li>
              ))}
            </ol>
          </div>

          <div className="exercise-section">
            <h3>Key Points</h3>
            <ul>
              {selectedExercise?.instructions.keyPoints.map((point, index) => (
                <li key={index}>{point}</li>
              ))}
            </ul>
          </div>

          <div className="exercise-section">
            <h3>Common Mistakes to Avoid</h3>
            <ul className="mistakes-list">
              {selectedExercise?.instructions.commonMistakes.map((mistake, index) => (
                <li key={index}>{mistake}</li>
              ))}
            </ul>
          </div>

          <div className="exercise-actions">
            <button className="start-session-btn" onClick={() => startExerciseSession(selectedExercise)}>
              Start Guided Session
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  const renderExerciseSession = () => (
    <div className="session-container-fullscreen">
      <div className="session-header">
        <h1>{activeSession?.exercise.name} Session</h1>
        <button className="end-session-btn" onClick={endExerciseSession}>
          End Session
        </button>
      </div>

      <div className="video-container-fullscreen">
        <img src={activeSession?.videoUrl} alt="Exercise Video Feed" className="video-feed-fullscreen" />
      </div>

      <div className="session-stats-overlay">
        <div className="stat-item">
          <span className="label">Reps:</span>
          <span className="value">{sessionStats.repCount}</span>
        </div>
        <div className="stat-item">
          <span className="label">Avg Score:</span>
          <span className="value">{sessionStats.avgScore.toFixed(1)}%</span>
        </div>
      </div>
    </div>
  );

  // --- MODIFIED: renderProgress ---
  const renderProgress = () => {
    // --- MODIFIED: Use state variables and filter ---
    const doctorFeedbackForUser = doctorFeedback.filter((f) => f.patientEmail === currentUser?.email);
    const patientHistory = sessionHistory.filter((s) => s.patientEmail === currentUser?.email);
    // ----------------------------------------------

    // --- Your original logic (UNCHANGED) ---
    return (
      <div className="dashboard-container">
        <nav className="sidebar">
          <div className="sidebar-header">
            <h3>🏥 Physio Assistant</h3>
          </div>
          <ul className="nav-menu">
            <li>
              <button onClick={() => setCurrentView('patient-dashboard')}>📊 Dashboard</button>
            </li>
            <li>
              <button onClick={() => setCurrentView('exercises')}>💪 Exercises</button>
            </li>
            <li className="active">
              <button onClick={() => setCurrentView('progress')}>📈 Progress</button>
            </li>
          </ul>
          <div className="sidebar-footer">
            <button onClick={handleLogout} className="logout-btn">
              🚪 Logout
            </button>
          </div>
        </nav>

        <main className="main-content">
          <header className="dashboard-header">
            <h1>Progress Analysis</h1>
            <p>Track your rehabilitation journey over time</p>
          </header>

          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon">📊</div>
              <div className="stat-content">
                <h3>{patientHistory.length}</h3>
                <p>Total Sessions</p>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon">⭐</div>
              <div className="stat-content">
                <h3>
                  {patientHistory.length > 0
                    ? (patientHistory.reduce((sum, s) => sum + s.avgScore, 0) / patientHistory.length).toFixed(1)
                    : 0}
                  %
                </h3>
                <p>Overall Avg Score</p>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon">💪</div>
              <div className="stat-content">
                <h3>
                  {patientHistory.length > 0
                    ? patientHistory.reduce((sum, s) => sum + s.reps, 0)
                    : 0}
                </h3>
                <p>Total Reps</p>
              </div>
            </div>
          </div>

          {doctorFeedbackForUser.length > 0 && (
            <div className="feedback-section">
              <h2>Doctor's Feedback</h2>
              <div className="feedback-list">
                {doctorFeedbackForUser
                  .sort((a, b) => new Date(b.date) - new Date(a.date))
                  .map((feedback) => (
                    <div key={feedback.id} className="feedback-card">
                      <div className="feedback-header">
                        <span className="feedback-doctor">Dr. {feedback.doctorName}</span>
                        <span className="feedback-date">
                          {new Date(feedback.date).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="feedback-message">{feedback.feedback}</div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {patientHistory.length > 0 && (
            <div className="progress-section">
              <h2>Score Trend</h2>
              <div className="simple-chart">
                {patientHistory.slice(0, 10).reverse().map((session, index) => (
                  <div key={session.id} className="chart-bar-container">
                    <div
                      className="chart-bar"
                      style={{ height: session.avgScore }}
                      title={`${session.exerciseName}: ${session.avgScore.toFixed(1)}%`}
                    ></div>
                    <div className="chart-label">{index + 1}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="progress-section">
            <h2>Session History</h2>
            {patientHistory.length === 0 ? (
              <p className="no-data-message">
                No sessions completed yet. Start exercising to see your progress here!
              </p>
            ) : (
              <div className="history-list">
                {patientHistory.slice(0, 20).map((session) => (
                  <div key={session.id} className="history-item">
                    <div className="history-date">
                      {new Date(session.date).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </div>
                    <div className="history-exercise">{session.exerciseName}</div>
                    <div className="history-stats">
                      <span>Reps: {session.reps}</span>
                      <span>Avg: {session.avgScore.toFixed(1)}%</span>
                      <span>Duration: {session.duration}s</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </main>
      </div>
    );
  };

  // --- MODIFIED: renderPatientsView ---
  const renderPatientsView = () => {
    // --- MODIFIED: Use state variables ---
    const patients = registeredUsers.filter((u) => u.type === 'patient');

    const getPatientHistory = (patientEmail) => {
      return sessionHistory.filter((session) => session.patientEmail === patientEmail);
    };

    const getPatientFeedback = (patientEmail) => {
      return doctorFeedback.filter((f) => f.patientEmail === patientEmail);
    };
    // ------------------------------------
    
    // --- Your original logic (UNCHANGED) ---
    return (
      <div className="dashboard-container">
        <nav className="sidebar">
          <div className="sidebar-header">
            <h3>🏥 Physio Assistant</h3>
          </div>
          <ul className="nav-menu">
            <li>
              <button onClick={() => setCurrentView('doctor-dashboard')}>📊 Dashboard</button>
            </li>
            <li className="active">
              <button onClick={() => setCurrentView('patients')}>👥 Patients</button>
            </li>
          </ul>
          <div className="sidebar-footer">
            <button onClick={handleLogout} className="logout-btn">
              🚪 Logout
            </button>
          </div>
        </nav>

        <main className="main-content">
          <header className="dashboard-header">
            <h1>Patient Management</h1>
            <p>View patient progress and provide feedback</p>
          </header>

          {patients.length === 0 ? (
            <div className="no-data-message">No patients registered yet.</div>
          ) : (
            <div className="patients-grid">
              {patients.map((patient) => {
                const history = getPatientHistory(patient.email);
                const feedback = getPatientFeedback(patient.email);
                const totalSessions = history.length;
                const avgScore = totalSessions > 0
                  ? (history.reduce((sum, s) => sum + s.avgScore, 0) / totalSessions).toFixed(1)
                  : 0;

                return (
                  <div key={patient.id} className="patient-detail-card">
                    <div className="patient-header">
                      <div>
                        <h3>{patient.name}</h3>
                        <p className="patient-email">{patient.email}</p>
                      </div>
                      <button
                        className="feedback-btn"
                        onClick={() => {
                          setSelectedPatient(patient);
                          setShowFeedbackModal(true);
                        }}
                      >
                        Provide Feedback
                      </button>
                    </div>

                    <div className="patient-stats-summary">
                      <div className="stat-item">
                        <span className="stat-label">Total Sessions</span>
                        <span className="stat-value">{totalSessions}</span>
                      </div>
                      <div className="stat-item">
                        <span className="stat-label">Avg Score</span>
                        <span className="stat-value">{avgScore}%</span>
                      </div>
                      <div className="stat-item">
                        <span className="stat-label">Feedback Given</span>
                        <span className="stat-value">{feedback.length}</span>
                      </div>
                    </div>

                    {history.length > 0 && (
                      <div className="patient-recent-sessions">
                        <h4>Recent Sessions</h4>
                        {history.slice(0, 3).map((session) => (
                          <div key={session.id} className="session-mini">
                            <span className="session-exercise">{session.exerciseName}</span>
                            <span className="session-date">{new Date(session.date).toLocaleDateString()}</span>
                            <span className="session-score">{session.avgScore.toFixed(1)}%</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {showFeedbackModal && (
            <div className="modal-overlay" onClick={() => setShowFeedbackModal(false)}>
              <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <h2>Provide Feedback for {selectedPatient?.name}</h2>
                <textarea
                  className="feedback-textarea"
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  placeholder="Enter your feedback here..."
                  rows={6}
                />

                <div className="modal-actions">
                  <button className="cancel-btn" onClick={() => setShowFeedbackModal(false)}>
                    Cancel
                  </button>
                  <button
                    className="submit-btn"
                    // --- MODIFIED: Post to DB ---
                    onClick={async () => {
                      if (feedbackText.trim()) {
                        const newFeedback = {
                          id: Date.now(), // Temp ID
                          patientEmail: selectedPatient.email,
                          patientName: selectedPatient.name,
                          doctorName: currentUser.name,
                          feedback: feedbackText,
                          date: new Date().toISOString()
                        };

                        // --- NEW: Post to DB ---
                        try {
                           const response = await fetch(`${APIBASEURL}/api/feedback`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify(newFeedback)
                          });
                          
                          if (response.ok) {
                            // --- Your original logic ---
                            const updated = [...doctorFeedback, newFeedback];
                            setDoctorFeedback(updated);
setShowFeedbackModal(false);
                            setFeedbackText('');
                            // --------------------------
                          } else {
                            alert('Failed to send feedback to server.');
                          }
                        } catch(error) {
                          console.error('Feedback error:', error);
                        }
                      }
                    }}
                  >
                    Send Feedback
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    );
  };

  // ============================================
  // MAIN RENDER (UNCHANGED)
  // ============================================

  switch (currentView) {
    case 'home':
      return renderHome();
    case 'user-type-selection':
      return renderUserTypeSelection();
    case 'login':
      return renderLogin();
    case 'patient-dashboard':
      return renderPatientDashboard();
    case 'doctor-dashboard':
      return renderDoctorDashboard();
    case 'patients':
      return renderPatientsView();
    case 'exercises':
      return renderExercises();
    case 'exercise-detail':
      return renderExerciseDetail();
    case 'exercise-session':
      return renderExerciseSession();
    case 'progress':
      return renderProgress();
    default:
      return renderHome();
  }
}

export default App;