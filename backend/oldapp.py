# ============================================
# UPDATED BACKEND: app.py
# Compatible with 5exswitch.py (5 exercises)
# ============================================

from flask import Flask, Response, request, jsonify
from flask_cors import CORS
import cv2
import threading
import time
from datetime import datetime

# Import your NEW 5-exercise code
from fivephysioaudio import SmartPhysioDemoAssistant

app = Flask(__name__)
CORS(app)  # Enable CORS for frontend connection

# Global variables
active_sessions = {}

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
        """Process video frames using 5exswitch.py logic"""
        while self.running and self.cap.isOpened():
            ret, frame = self.cap.read()
            if not ret:
                break

            # Flip frame (like your original code)
            frame = cv2.flip(frame, 1)

            # Convert to RGB for MediaPipe
            rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            result = self.assistant.pose.process(rgb)

            if result.pose_landmarks and result.pose_landmarks.landmark:
                # YOUR CODE - analyze_form returns data dict
                data = self.assistant.analyze_form(
                    result.pose_landmarks.landmark,
                    self.assistant.current_ex
                )

                # YOUR CODE - Draw landmarks with form status
                frame = self.assistant.draw_landmarks(
                    frame,
                    result.pose_landmarks,
                    data['form_status'],
                    self.assistant.current_ex
                )

                # YOUR CODE - Draw feedback
                frame = self.assistant.draw_feedback(frame, data)
            else:
                # No pose detected message
                cv2.putText(frame, "No pose detected", (30, 80), 
                           cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 0, 255), 2)

            # Store processed frame
            self.latest_frame = frame.copy()
            time.sleep(0.03)  # ~30 FPS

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
# API ENDPOINTS
# ============================================

@app.route('/health', methods=['GET'])
def health_check():
    return jsonify({
        'status': 'healthy',
        'message': 'Video streaming backend is running',
        'timestamp': datetime.now().isoformat()
    }), 200


@app.route('/api/exercises', methods=['GET'])
def get_exercises():
    """Return list of available exercises"""
    exercises = [
        {
            'id': 1,
            'name': 'Squat',
            'code': 'squat',
            'description': 'Lower body strength exercise targeting quads and glutes'
        },
        {
            'id': 2,
            'name': 'Shoulder Abduction',
            'code': 'abduction',
            'description': 'Upper body exercise for shoulder mobility and strength'
        },
        {
            'id': 3,
            'name': 'Elbow Flexion',
            'code': 'elbow',
            'description': 'Arm rehabilitation exercise targeting elbow joint mobility'
        },
        {
            'id': 4,
            'name': 'Hip Flexion',
            'code': 'hipflex',
            'description': 'Improves hip mobility and strengthens the lower body'
        },
        {
            'id': 5,
            'name': 'Wrist Extension',
            'code': 'wristext',
            'description': 'Rehabilitation and flexibility exercise focusing on wrist extension'
        }
    ]
    return jsonify({'exercises': exercises}), 200


@app.route('/api/start-session', methods=['POST'])
def start_session():
    """Start a new exercise session with video streaming"""
    try:
        data = request.json
        session_id = data.get('sessionId')
        exercise = data.get('exercise', 'squat').lower()

        print(f"📝 Starting video session: {session_id}, exercise: {exercise}")

        # Validate exercise - NOW SUPPORTS 5 EXERCISES
        valid_exercises = ['squat', 'abduction', 'elbow', 'hipflex', 'wristext']
        if exercise not in valid_exercises:
            return jsonify({'error': f'Invalid exercise. Must be one of: {valid_exercises}'}), 400

        # Create and start video session
        session = VideoStreamSession(session_id, exercise)
        session.start()
        active_sessions[session_id] = session

        print(f"✅ Video session started: {session_id}")

        return jsonify({
            'success': True,
            'sessionId': session_id,
            'exercise': exercise,
            'videoUrl': f'/video_feed/{session_id}'
        }), 200

    except Exception as e:
        print(f"❌ Error starting session: {str(e)}")
        import traceback
        traceback.print_exc()
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/video_feed/<session_id>')
def video_feed(session_id):
    """Stream the annotated video feed"""

    def generate():
        if session_id not in active_sessions:
            print(f"⚠️ Session {session_id} not found")
            return

        session = active_sessions[session_id]
        print(f"🎥 Starting video stream for {session_id}")

        while session.running:
            if session.latest_frame is not None:
                # Encode frame as JPEG
                ret, buffer = cv2.imencode('.jpg', session.latest_frame)
                if ret:
                    frame = buffer.tobytes()
                    yield (b'--frame\r\n'
                           b'Content-Type: image/jpeg\r\n\r\n' + frame + b'\r\n')
            time.sleep(0.03)  # ~30 FPS

    return Response(generate(),
                    mimetype='multipart/x-mixed-replace; boundary=frame')


@app.route('/api/session-stats/<session_id>', methods=['GET'])
def get_session_stats(session_id):
    """Get real-time statistics for an active session"""
    try:
        if session_id not in active_sessions:
            return jsonify({'error': 'Session not found'}), 404

        session = active_sessions[session_id]
        stats = session.get_current_stats()

        return jsonify({
            'success': True,
            'stats': stats
        }), 200

    except Exception as e:
        print(f"❌ Error getting stats: {str(e)}")
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/end-session', methods=['POST'])
def end_session():
    """End an exercise session"""
    try:
        data = request.json
        session_id = data.get('sessionId')

        print(f"🛑 Ending session: {session_id}")

        if session_id not in active_sessions:
            return jsonify({'error': 'Session not found'}), 404

        session = active_sessions[session_id]
        stats = session.get_current_stats()

        # Calculate summary
        duration = (datetime.now() - session.start_time).total_seconds()

        summary = {
            'sessionId': session_id,
            'exercise': session.exercise,
            'totalReps': stats['repCount'],
            'avgScore': stats['avgScore'],
            'lastScore': stats['lastScore'],
            'duration': round(duration, 2)
        }

        # Stop and cleanup
        session.stop()
        del active_sessions[session_id]

        print(f"✅ Session ended: {stats['repCount']} reps, {stats['avgScore']:.1f} avg score")

        return jsonify({
            'success': True,
            'summary': summary
        }), 200

    except Exception as e:
        print(f"❌ Error ending session: {str(e)}")
        import traceback
        traceback.print_exc()
        return jsonify({'success': False, 'error': str(e)}), 500


if __name__ == '__main__':
    print("\n" + "="*70)
    print("🎥 SMART PHYSIOTHERAPY ASSISTANT - VIDEO STREAMING BACKEND")
    print("="*70)
    print("✅ 5 Exercises Supported:")
    print("   1. Squat")
    print("   2. Shoulder Abduction")
    print("   3. Elbow Flexion")
    print("   4. Hip Flexion (NEW)")
    print("   5. Wrist Extension (NEW)")
    print("✅ Server: http://localhost:5000")
    print("✅ Health check: http://localhost:5000/health")
    print("✅ Press CTRL+C to quit")
    print("="*70 + "\n")

    app.run(host='0.0.0.0', port=5000, debug=True, threaded=True)
