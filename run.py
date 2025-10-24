# run.py - Main application entry point
import os
import sys
from backend.app import app, socketio

if __name__ == '__main__':
    # Get port from environment variable or default to 5000
    port = int(os.environ.get('PORT', 5000))
    
    # Check if running in development mode
    debug_mode = os.environ.get('FLASK_ENV') == 'development'
    
    print(f"🎯 Starting QuizLive Backend Server...")
    print(f"📍 Running on: http://localhost:{port}")
    print(f"🔧 Debug mode: {debug_mode}")
    
    try:
        socketio.run(
            app,
            debug=debug_mode,
            host='0.0.0.0',
            port=port,
            use_reloader=debug_mode
        )
    except KeyboardInterrupt:
        print("\n👋 QuizLive server stopped")
        sys.exit(0)
    except Exception as e:
        print(f"❌ Error starting server: {e}")
        sys.exit(1)

# Additional development scripts
"""
# start-dev.py - Development startup script
import subprocess
import time
import threading
import os

def start_backend():
    print("🐍 Starting Python Flask backend...")
    os.chdir('backend')
    subprocess.run(['python', 'app.py'])

def start_frontend():
    print("🅰️ Starting Angular frontend...")
    time.sleep(3)  # Wait for backend to start
    os.chdir('frontend')
    subprocess.run(['ng', 'serve', '--open'])

if __name__ == '__main__':
    print("🚀 Starting QuizLive Development Environment...")
    
    # Start backend in separate thread
    backend_thread = threading.Thread(target=start_backend)
    backend_thread.daemon = True
    backend_thread.start()
    
    # Start frontend in main thread
    start_frontend()
"""