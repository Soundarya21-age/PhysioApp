# Smart Physiotherapy Assistant

An AI-powered physiotherapy rehabilitation platform with real-time exercise tracking and progress monitoring.

## Features

- 🏥 **Engaging Dashboard** - Beautiful, user-friendly interface
- 🔐 **Dual Role System** - Separate experiences for Patients and Doctors
- 💪 **Exercise Library** - Including Squat, Shoulder Abduction, Elbow Flexion, Wrist Flexion/Extension, Hip Flexion/Extension
- 📊 **Progress Tracking** - Monitor rehabilitation progress with detailed analytics
- 👨‍⚕️ **Patient Management** - Doctors can track and manage multiple patients
- 🎯 **Real-time Feedback** - AI-powered form correction and guidance

## Project Structure

```
smart-physiotherapy-assistant/
├── public/
│   └── index.html
├── src/
│   ├── App.js          # Main application component
│   ├── App.css         # Application styling
│   ├── index.js        # React entry point
│   ├── index.css       # Global styles
│   └── config.js       # API configuration
├── package.json
├── .gitignore
└── README.md
```

## Setup Instructions

### Step 1: Install Dependencies

```bash
npm install
```

This will install all required packages including React, React-DOM, and development tools.

### Step 2: Start the Development Server

```bash
npm start
```

The application will open in your browser at `http://localhost:3000`

### Step 3: Backend Configuration

Update the `src/config.js` file to point to your backend API:

```javascript
export const API_BASE_URL = 'http://localhost:5000';
```

## Available Scripts

- `npm start` - Runs the app in development mode
- `npm run build` - Builds the app for production
- `npm test` - Runs the test suite
- `npm run eject` - Ejects from Create React App (one-way operation)

## Login Credentials (Mock)

**Patient Login:**
- Email: Any valid email format
- Password: Any password

**Doctor Login:**
- Email: Any valid email format
- Password: Any password

*Note: This is a mock authentication. Integrate with your backend for real authentication.*

## Exercise List

1. **Squat** - Lower body strength exercise
2. **Shoulder Abduction** - Upper body mobility
3. **Elbow Flexion** - Arm rehabilitation
4. **Wrist Flexion** - Wrist flexibility (NEW)
5. **Wrist Extension** - Forearm strength (NEW)
6. **Hip Flexion** - Hip mobility (NEW)
7. **Hip Extension** - Hip and glute strength (NEW)

## Technologies Used

- React 18.2.0
- React DOM 18.2.0
- CSS3 with Gradients and Animations
- React Hooks (useState, useEffect, useRef)

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## License

MIT License

## Contact

For support or inquiries, please contact your development team.
