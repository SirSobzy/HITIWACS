from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from flask_jwt_extended import JWTManager
from flask_cors import CORS

db = SQLAlchemy()
jwt = JWTManager()

def create_app(config_class='app.config.Config'):
    app = Flask(__name__)
    app.config.from_object(config_class)
    
    # Initialize extensions
    db.init_app(app)
    jwt.init_app(app)
    CORS(app)
    
    # Register blueprints
    from app.routes.users import bp as users_bp
    from app.routes.malicious import bp as malicious_bp
    from app.routes.dashboard import bp as dashboard_bp
    from app.routes.blocked_access import bp as blocked_access_bp
    
    app.register_blueprint(blocked_access_bp)
    app.register_blueprint(dashboard_bp)
    app.register_blueprint(users_bp)
    app.register_blueprint(malicious_bp)

    # Create database tables
    with app.app_context():
        db.create_all()

    return app