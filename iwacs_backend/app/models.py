from app import db
from datetime import datetime
from werkzeug.security import generate_password_hash, check_password_hash

    
class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(50), unique=True)
    password = db.Column(db.String(100))
    email = db.Column(db.String(100), unique=True)
    is_admin = db.Column(db.Boolean, default=False)
    created_on = db.Column(db.DateTime, default=datetime.utcnow)
    
    def __repr__(self):
        return f'<User {self.username}>'
    
    def set_password(self, password):
        self.password = generate_password_hash(password)
        
    def check_password(self, password):
        return check_password_hash(self.password, password)

class MaliciousSite(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    domain = db.Column(db.String(255), index=True, unique=True)
    url = db.Column(db.String(500))
    reason = db.Column(db.String(255), default="")
    source = db.Column(db.String(50), default="scan")
    date_added = db.Column(db.DateTime, default=datetime.utcnow)
    
    def to_dict(self):
        return {
            'id': self.id,
            'domain': self.domain,
            'url': self.url,
            'reason': self.reason,
            'source': self.source,
            'date_added': self.date_added.isoformat()
        }

class BlockedRequest(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    url = db.Column(db.String(500))
    ip_address = db.Column(db.String(50))
    user_agent = db.Column(db.String(500))
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)
    reason = db.Column(db.String(255))
    category = db.Column(db.String(50))
    
    def __repr__(self):
        return f'<BlockedRequest {self.url}>'
    
    def to_dict(self):
        return {
            'id': self.id,
            'url': self.url,
            'ip_address': self.ip_address,
            'user_agent': self.user_agent,
            'timestamp': self.timestamp.isoformat(),
            'reason': self.reason,
            'category': self.category
        }

class GlobalSetting(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    key = db.Column(db.String(50), unique=True, index=True)
    value = db.Column(db.String(255))
    description = db.Column(db.String(255))
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def to_dict(self):
        return {
            'key': self.key,
            'value': self.value,
            'description': self.description,
            'updated_at': self.updated_at.isoformat()
        }

class TrafficLog(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    url = db.Column(db.String(1000))
    host = db.Column(db.String(255))
    ip_address = db.Column(db.String(50))
    method = db.Column(db.String(10))
    status_code = db.Column(db.Integer)
    action = db.Column(db.String(20)) # 'Allowed' or 'Blocked'
    category = db.Column(db.String(50)) # 'Academic', 'Non-Academic', 'Malicious', etc.
    content_type = db.Column(db.String(100))
    bytes_sent = db.Column(db.BigInteger, default=0)
    bytes_received = db.Column(db.BigInteger, default=0)
    bytes_saved = db.Column(db.BigInteger, default=0)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)
    
    def to_dict(self):
        return {
            'id': self.id,
            'url': self.url,
            'host': self.host,
            'ip_address': self.ip_address,
            'status_code': self.status_code,
            'action': self.action,
            'category': self.category,
            'content_type': self.content_type,
            'bytes_total': self.bytes_sent + self.bytes_received,
            'bytes_saved': self.bytes_saved,
            'timestamp': self.timestamp.isoformat()
        }