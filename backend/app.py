# OLD app.py - With Database (Minimal Integration)

from flask import Flask, Response, request, jsonify
from flask_cors import CORS
import cv2
import threading
import time
from datetime import datetime
import os

# --- NEW: DB Imports ---
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy.exc import IntegrityError

# Import your 5-exercise code
from fivephysioaudio import SmartPhysioDemoAssistant

app = Flask(__name__)
CORS(app)

# --- NEW: DB Configuration ---
basedir = os.path.abspath(os.path.dirname(__file__))
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///' + os.path.join(basedir, 'physio_minimal.db')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
db = SQLAlchemy(app)

# --- Your Original Global Variables ---
active_sessions = {}

# --- NEW: Database Models ---
# These models are designed to match your localStorage structure

class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(100), unique=True, nullable=False)
    password = db.Column(db.String(100), nullable=False) # Note: Storing plain text, just like your original
    user_type = db.Column(db.String(20), nullable=False)
    registered_at = db.Column(db.DateTime, default=datetime.utcnow)

class ExerciseSession(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    date = db.Column(db.DateTime, default=datetime.utcnow)
    patient_email = db.Column(db.String(100), nullable=False) # Using email as key, like your original
    patient_name = db.Column(db.String(100), nullable=False)
    exercise_name = db.Column(db.String(50), nullable=False)
    reps = db.Column(db.Integer, nullable=False)
    avg_score = db.Column(db.Float, nullable=False)
    last_score = db.Column(db.Float, nullable=False)
    duration = db.Column(db.Float, nullable=False)

class Feedback(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    date = db.Column(db.DateTime, default=datetime.utcnow)
    patient_email = db.Column(db.String(100), nullable=False)
    patient_name = db.Column(db.String(100), nullable=False)
    doctor_name = db.Column(db.String(100), nullable=False)
    feedback = db.Column(db.Text, nullable=False)


# --- Your Original Video Stream Class (UNCHANGED) ---
class VideoStreamSession:
    """Manages a video streaming session"""
    def __init__(self, session_id, exercise):
        self.session_id = session_id
        self.exercise = exercise
        self.assistant = SmartPhysioDemoAssistant(exercise, "assisted")
        self.running = False
        self.cap = None
        self.thread = None
        self.latest_frame = None
        self.start_time = datetime.now()

    def start(self):
        """Start video capture"""
        self.running = True
        self.cap = cv2.VideoCapture(0)
        self.cap.set(cv2.CAP_PROP_FRAME_WIDTH, 1280)
        self.cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 720)
        self.thread = threading.Thread(target=self._process_video)
        self.thread.daemon = True
        self.thread.start()
        print(f"✅ Video thread started for {self.session_id}")

    def stop(self):
        """Stop video capture"""
        self.running = False
        if self.cap:
            self.cap.release()
        if self.thread:
            self.thread.join()
        print(f"🛑 Video stopped for {self.session_id}")

    def _process_video(self):
        """Process video frames"""
        while self.running and self.cap.isOpened():
            ret, frame = self.cap.read()
            if not ret:
                break

            frame = cv2.flip(frame, 1)
            rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            result = self.assistant.pose.process(rgb)

            if result.pose_landmarks and result.pose_landmarks.landmark:
                data = self.assistant.analyze_form(
                    result.pose_landmarks.landmark,
                    self.assistant.current_ex
                )
                frame = self.assistant.draw_landmarks(
                    frame,
                    result.pose_landmarks,
                    data['form_status'],
                    self.assistant.current_ex
                )
                frame = self.assistant.draw_feedback(frame, data)
            else:
                cv2.putText(frame, "No pose detected", (30, 80),
                           cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 0, 255), 2)

            self.latest_frame = frame.copy()
            time.sleep(0.03)

    def get_current_stats(self):
        """Get current exercise statistics"""
        ex = self.assistant.current_ex
        state = self.assistant.exercises[ex]
        return {
            'repCount': state['repcount'],
            'phase': state['phase'],
            'feedback': state.get('feedback', ''),
            'lastScore': state['rep_scores'][-1] if state['rep_scores'] else 0,
            'avgScore': sum(state['rep_scores']) / len(state['rep_scores']) if state['rep_scores'] else 0
        }

# ============================================
# Your Original API ENDPOINTS (UNCHANGED)
# ============================================

@app.route('/health', methods=['GET'])
def health_check():
    return jsonify({
        'status': 'healthy',
        'message': 'Backend running',
        'timestamp': datetime.now().isoformat()
    }), 200

@app.route('/api/exercises', methods=['GET'])
def get_exercises():
    """Return list of available exercises"""
    exercises = [
        {'id': 1, 'name': 'Squat', 'code': 'squat', 'description': 'Lower body strength exercise'},
        {'id': 2, 'name': 'Shoulder Abduction', 'code': 'abduction', 'description': 'Upper body exercise'},
        {'id': 3, 'name': 'Elbow Flexion', 'code': 'elbow', 'description': 'Arm rehabilitation'},
        {'id': 4, 'name': 'Hip Flexion', 'code': 'hipflex', 'description': 'Hip mobility'},
        {'id': 5, 'name': 'Wrist Extension', 'code': 'wristext', 'description': 'Wrist rehabilitation'}
    ]
    return jsonify({'exercises': exercises}), 200

@app.route('/api/start-session', methods=['POST'])
def start_session():
    """Start a new exercise session"""
    try:
        data = request.json
        session_id = data.get('sessionId')
        exercise = data.get('exercise', 'squat').lower()
        print(f"📝 Starting session: {session_id}, exercise: {exercise}")

        valid_exercises = ['squat', 'abduction', 'elbow', 'hipflex', 'wristext']
        if exercise not in valid_exercises:
            return jsonify({'error': f'Invalid exercise'}), 400

        session = VideoStreamSession(session_id, exercise)
        session.start()
        active_sessions[session_id] = session

        return jsonify({
            'success': True,
            'sessionId': session_id,
            'exercise': exercise,
            'videoUrl': f'/video_feed/{session_id}'
        }), 200
    except Exception as e:
        print(f"❌ Error: {str(e)}")
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/video_feed/<session_id>')
def video_feed(session_id):
    """Stream the annotated video feed"""
    def generate():
        if session_id not in active_sessions:
            return
        session = active_sessions[session_id]
        while session.running:
            if session.latest_frame is not None:
                ret, buffer = cv2.imencode('.jpg', session.latest_frame)
                if ret:
                    frame = buffer.tobytes()
                    yield (b'--frame\r\n'
                          b'Content-Type: image/jpeg\r\n\r\n' + frame + b'\r\n')
            time.sleep(0.03)

    return Response(generate(), mimetype='multipart/x-mixed-replace; boundary=frame')

@app.route('/api/session-stats/<session_id>', methods=['GET'])
def get_session_stats(session_id):
    """Get real-time stats for session"""
    try:
        if session_id not in active_sessions:
            return jsonify({'error': 'Session not found'}), 404
        session = active_sessions[session_id]
        stats = session.get_current_stats()
        return jsonify({'success': True, 'stats': stats}), 200
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

# ============================================
# MODIFIED & NEW API ENDPOINTS (FOR DB)
# ============================================

@app.route('/api/end-session', methods=['POST'])
def end_session():
    """End an exercise session"""
    try:
        data = request.json
        session_id = data.get('sessionId')
        
        # --- NEW: Get user info from request (sent by frontend) ---
        patient_email = data.get('patientEmail')
        patient_name = data.get('patientName')
        # -----------------------------------------------------------

        print(f"🛑 Ending session: {session_id}")

        if session_id not in active_sessions:
            return jsonify({'error': 'Session not found'}), 404

        session = active_sessions[session_id]
        stats = session.get_current_stats()
        duration = (datetime.now() - session.start_time).total_seconds()

        summary = {
            'sessionId': session_id,
            'exercise': session.exercise,
            'totalReps': stats['repCount'],
            'avgScore': stats['avgScore'],
            'lastScore': stats['lastScore'],
            'duration': round(duration, 2)
        }

        # --- Your original logic (UNCHANGED) ---
        session.stop()
        del active_sessions[session_id]
        print(f"✅ Session ended")
        # ----------------------------------------

        # --- NEW: Save session to database ---
        if patient_email and patient_name:
            new_session = ExerciseSession(
                patient_email=patient_email,
                patient_name=patient_name,
                exercise_name=summary['exercise'],
                reps=summary['totalReps'],
                avg_score=summary['avgScore'],
                last_score=summary['lastScore'],
                duration=summary['duration']
            )
            db.session.add(new_session)
            db.session.commit()
            print(f"✅ Session saved to DB for {patient_email}")
        else:
            print(f"⚠️ Session not saved to DB: missing patient email or name")
        # -------------------------------------

        return jsonify({'success': True, 'summary': summary}), 200
    except Exception as e:
        db.session.rollback()
        print(f"❌ Error: {str(e)}")
        return jsonify({'success': False, 'error': str(e)}), 500

# --- NEW: API for User Registration (replaces localStorage) ---
@app.route('/api/register', methods=['POST'])
def register():
    try:
        data = request.json or {}

        # Basic validation
        name = data.get('name')
        email = data.get('email')
        password = data.get('password')
        user_type = data.get('type')
        registered_at_raw = data.get('registeredAt')

        if not (name and email and password and user_type):
            return jsonify({'error': 'Missing required user fields'}), 400

        # Prevent duplicate email registrations
        existing = User.query.filter_by(email=email).first()
        if existing:
            return jsonify({'error': 'User with this email already exists'}), 400

        # Parse registration time if provided
        if registered_at_raw:
            try:
                registered_at = datetime.fromisoformat(registered_at_raw.replace('Z', '+00:00'))
            except Exception:
                registered_at = datetime.utcnow()
        else:
            registered_at = datetime.utcnow()

        new_user = User(
            name=name,
            email=email,
            password=password, # Storing plain text, as in your original
            user_type=user_type,
            registered_at=registered_at
        )
        db.session.add(new_user)
        db.session.commit()
        return jsonify({
            'id': new_user.id,
            'name': new_user.name,
            'email': new_user.email,
            'type': new_user.user_type,
            'registeredAt': new_user.registered_at.isoformat()
        }), 201
    except Exception as e:
        db.session.rollback()
        # Handle common integrity error (e.g., unique constraint)
        if isinstance(e, IntegrityError):
            return jsonify({'error': 'User with this email already exists'}), 400
        return jsonify({'error': str(e)}), 500

# --- NEW: API to GET all users (replaces localStorage) ---
@app.route('/api/users', methods=['GET'])
def get_users():
    try:
        users = User.query.all()
        user_list = [{
            'id': u.id,
            'name': u.name,
            'email': u.email,
            'password': u.password,
            'type': u.user_type,
            'registeredAt': u.registered_at.isoformat()
        } for u in users]
        return jsonify(user_list), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# --- NEW: API for Feedback (replaces localStorage) ---
@app.route('/api/feedback', methods=['GET', 'POST'])
def handle_feedback():
    if request.method == 'POST':
        try:
            data = request.json
            new_feedback = Feedback(
                patient_email=data.get('patientEmail'),
                patient_name=data.get('patientName'),
                doctor_name=data.get('doctorName'),
                feedback=data.get('feedback'),
                date=datetime.fromisoformat(data.get('date').replace('Z', '+00:00'))
            )
            db.session.add(new_feedback)
            db.session.commit()
            return jsonify(data), 201
        except Exception as e:
            db.session.rollback()
            return jsonify({'error': str(e)}), 500
    
    if request.method == 'GET':
        try:
            feedbacks = Feedback.query.all()
            feedback_list = [{
                'id': f.id,
                'patientEmail': f.patient_email,
                'patientName': f.patient_name,
                'doctorName': f.doctor_name,
                'feedback': f.feedback,
                'date': f.date.isoformat()
            } for f in feedbacks]
            return jsonify(feedback_list), 200
        except Exception as e:
            return jsonify({'error': str(e)}), 500

# --- NEW: API for Session History (replaces localStorage) ---
@app.route('/api/history', methods=['GET'])
def get_history():
    try:
        sessions = ExerciseSession.query.all()
        history_list = [{
            'id': s.id,
            'date': s.date.isoformat(),
            'patientEmail': s.patient_email,
            'patientName': s.patient_name,
            'exerciseName': s.exercise_name,
            'reps': s.reps,
            'avgScore': s.avg_score,
            'lastScore': s.last_score,
            'duration': s.duration
        } for s in sessions]
        return jsonify(history_list), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500


# --- Main execution ---
if __name__ == '__main__':
    # --- NEW: Create DB tables if they don't exist ---
    with app.app_context():
        db.create_all()
    # ------------------------------------------------
    
    print("\n" + "="*70)
    print("🎥 SMART PHYSIOTHERAPY ASSISTANT - (Minimal DB) BACKEND")
    print("="*70)
    print("✅ 5 Exercises Supported")
    print("✅ Database: sqlite:///physio_minimal.db")
    print("✅ Server: http://localhost:5000")
    print("✅ Press CTRL+C to quit")
    print("="*70 + "\n")
    app.run(host='0.0.0.0', port=5000, debug=True, threaded=True)