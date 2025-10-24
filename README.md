# QuizLive - Interactive Quiz Platform

A real-time quiz platform built with **Angular 17** (TypeScript) frontend and **Python Flask** backend with WebSocket support.

## 🚀 Features

- **Real-time Quiz Sessions** - Live interaction with WebSocket support
- **Modern Angular Frontend** - Built with Angular 17, TypeScript, and SCSS
- **RESTful API** - Python Flask backend with comprehensive API endpoints
- **Responsive Design** - Mobile-friendly interface with modern UI/UX
- **Live Leaderboards** - Real-time scoring and participant tracking
- **Easy Quiz Creation** - Intuitive form-based quiz builder
- **Instant Join** - Simple 6-digit code system for participants

## 🏗️ Project Structure

```
quiz-live-website/
├── backend/                    # Python Flask Backend
│   ├── app.py                 # Main Flask application
│   ├── requirements.txt       # Python dependencies
│   └── ...
├── frontend/                   # Angular Frontend
│   ├── src/
│   │   ├── app/
│   │   │   ├── components/    # Angular components
│   │   │   ├── services/      # Angular services
│   │   │   ├── models/        # TypeScript interfaces
│   │   │   └── ...
│   │   ├── styles.scss        # Global styles
│   │   └── ...
│   ├── angular.json           # Angular CLI config
│   ├── package.json           # Node.js dependencies
│   └── tsconfig.json          # TypeScript config
└── README.md
```

## 🛠️ Installation & Setup

### Prerequisites

- **Node.js** (v18 or higher)
- **Python** (3.8 or higher)
- **npm** or **yarn**
- **Git**

### Backend Setup (Python Flask)

1. **Navigate to backend directory**
   ```bash
   cd quiz-live-website/backend
   ```

2. **Create virtual environment**
   ```bash
   python -m venv venv
   
   # Windows
   venv\Scripts\activate
   
   # macOS/Linux
   source venv/bin/activate
   ```

3. **Install Python dependencies**
   ```bash
   pip install -r requirements.txt
   ```

4. **Run the Flask application**
   ```bash
   python app.py
   ```

   The backend will run on `http://localhost:5000`

### Frontend Setup (Angular)

1. **Navigate to frontend directory**
   ```bash
   cd quiz-live-website/frontend
   ```

2. **Install Node.js dependencies**
   ```bash
   npm install
   # or
   yarn install
   ```

3. **Install Angular CLI globally (if not installed)**
   ```bash
   npm install -g @angular/cli
   ```

4. **Run the Angular development server**
   ```bash
   ng serve
   # or
   npm start
   ```

   The frontend will run on `http://localhost:4200`

## 🎯 Usage

### For Quiz Creators (Teachers/Hosts)

1. **Open the application** at `http://localhost:4200`
2. **Click "Create Quiz"**
3. **Fill in quiz details:**
   - Quiz title and description
   - Add multiple questions with 4 options each
   - Mark the correct answer for each question
4. **Click "Create Quiz"** to generate a 6-digit code
5. **Share the code** with participants
6. **Start the quiz** when everyone has joined

### For Participants (Students)

1. **Open the application** at `http://localhost:4200`
2. **Click "Join Quiz"**
3. **Enter the 6-digit quiz code** and your name
4. **Wait for the host** to start the quiz
5. **Answer questions** as they appear
6. **View your results** on the final leaderboard

## 🔧 Development

### Project Commands

#### Backend
```bash
# Run Flask development server
python app.py

# Install new Python package
pip install package-name
pip freeze > requirements.txt
```

#### Frontend
```bash
# Start development server
ng serve

# Build for production
ng build --prod

# Generate new component
ng generate component component-name

# Generate new service
ng generate service service-name

# Run tests
ng test

# Install new npm package
npm install package-name
```

### Code Structure

#### Angular Components
- **MainMenuComponent** - Landing page with create/join options
- **QuizCreatorComponent** - Form-based quiz creation interface
- **QuizJoinComponent** - Join quiz with code and name
- **QuizHostComponent** - Host view showing participants and quiz control
- **QuizPlayComponent** - Live quiz playing interface
- **QuizResultsComponent** - Final results and leaderboard

#### Angular Services
- **QuizService** - API calls and state management
- **WebSocketService** - Real-time communication
- **ParticipantService** - Participant management

#### Flask API Endpoints
- `POST /api/quiz/create` - Create new quiz
- `POST /api/quiz/{code}/join` - Join quiz
- `GET /api/quiz/{code}/participants` - Get participants
- `POST /api/quiz/{code}/start` - Start quiz
- `GET /api/quiz/{code}/question` - Get current question
- `POST /api/quiz/{code}/answer` - Submit answer
- `POST /api/quiz/{code}/next` - Next question
- `GET /api/quiz/{code}/results` - Get results

## 🌐 Deployment

### Frontend Deployment
```bash
# Build for production
ng build --prod

# Deploy dist/ folder to your web server
# (Nginx, Apache, Vercel, Netlify, etc.)
```

### Backend Deployment
```bash
# Install production dependencies
pip install gunicorn

# Run with Gunicorn
gunicorn --worker-class eventlet -w 1 --bind 0.0.0.0:5000 app:app
```

### Environment Configuration

Update environment files for production:

**frontend/src/environments/environment.prod.ts**
```typescript
export const environment = {
  production: true,
  apiUrl: 'https://your-api-domain.com/api',
  socketUrl: 'https://your-api-domain.com'
};
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License.

## 🆘 Troubleshooting

### Common Issues

1. **CORS Errors**
   - Make sure Flask-CORS is installed and configured
   - Check that frontend is making requests to correct backend URL

2. **WebSocket Connection Issues**
   - Ensure Flask-SocketIO is installed
   - Check that WebSocket URL matches backend server

3. **Angular Build Errors**
   - Run `npm install` to ensure all dependencies are installed
   - Check Angular and TypeScript versions compatibility

4. **Python Import Errors**
   - Activate virtual environment
   - Install requirements: `pip install -r requirements.txt`

### Development Tips

- Use Chrome DevTools Network tab to debug API calls
- Check browser console for JavaScript errors
- Use Flask debug mode during development
- Enable Angular source maps for easier debugging

## 📞 Support

If you encounter any issues or have questions, please:
1. Check the troubleshooting section above
2. Review the project documentation
3. Create an issue on GitHub with detailed error information

---

**Built with ❤️ using Angular 17, TypeScript, Python Flask, and WebSockets**