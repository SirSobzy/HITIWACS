# app/config.py
import os
from datetime import timedelta
import urllib.parse

class Config:
    # Database config
    _db_password = urllib.parse.quote_plus("iwacs_password")
    SQLALCHEMY_DATABASE_URI = os.environ.get('DATABASE_URL') or f'mysql+pymysql://iwacs_user:{_db_password}@localhost/iwacs_scanner'
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    
    # JWT config
    JWT_SECRET_KEY = os.environ.get('JWT_SECRET_KEY') or 'development-jwt-secret'
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=48)
    
    # Security settings
    SECRET_KEY = os.environ.get('SECRET_KEY') or 'development-secret-key'
    
    # Cross-Origin settings
    CORS_HEADERS = 'Content-Type,Authorization'

class DevelopmentConfig(Config):
    DEBUG = True
    
class ProductionConfig(Config):
    DEBUG = False
    
    # Use more secure settings in production
    JWT_COOKIE_SECURE = True
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(minutes=30)
    
    # Use environment variables for all secrets in production
    JWT_SECRET_KEY = os.environ.get('JWT_SECRET_KEY')
    SECRET_KEY = os.environ.get('SECRET_KEY')
    
    # Database URL must be set in environment
    SQLALCHEMY_DATABASE_URI = os.environ.get('DATABASE_URL')

# Default to development config unless production is explicitly specified
config = ProductionConfig if os.environ.get('FLASK_ENV') == 'production' else DevelopmentConfig