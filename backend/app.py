import eventlet
eventlet.monkey_patch()

from flask import Flask, jsonify
from flask_cors import CORS
from config import Config
from extensions import db, socketio, migrate

def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)
    
    # Initialize extensions with app
    db.init_app(app)
    
    # Configure CORS properly
    CORS(app, resources={
        r"/api/*": {
            "origins": ["http://localhost:4200"],
            "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
            "allow_headers": ["Content-Type", "Authorization"],
            "supports_credentials": True
        }
    })
    
    socketio.init_app(app, cors_allowed_origins="http://localhost:4200", async_mode='eventlet')
    migrate.init_app(app, db)
    
    @app.route('/')
    def index():
        return jsonify({"message": "Server is running!", "status": "ok"})
    
    from routes.quiz_routes import quiz_bp
    from routes.participant_routes import participant_bp
    
    app.register_blueprint(quiz_bp, url_prefix='/api/quiz')
    app.register_blueprint(participant_bp, url_prefix='/api/participant')
    
    with app.app_context():
        import websocket_events
        db.create_all()
    
    return app

if __name__ == '__main__':
    app = create_app()
    socketio.run(app, debug=True, host='0.0.0.0', port=5000)
