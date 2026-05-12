from flask import Blueprint, jsonify, request
from app.models import MaliciousSite, BlockedRequest
from app.utils.db_manager import DBManager
from flask_jwt_extended import jwt_required, get_jwt_identity
from app import db
from datetime import datetime
import time

bp = Blueprint('malicious', __name__)

@bp.route('/api/malicious/list', methods=['GET'])
@jwt_required()
def list_malicious():
    limit = request.args.get('limit', 1000, type=int)
    sites = MaliciousSite.query.order_by(MaliciousSite.date_added.desc()).limit(limit).all()
    
    return jsonify({
        'status': 'success',
        'count': len(sites),
        'sites': [site.to_dict() for site in sites]
    }), 200

@bp.route('/api/malicious/add', methods=['POST'])
@jwt_required()
def add_malicious():
    url = request.json.get('url')
    reason = request.json.get('reason', 'Manually Restricted')
    
    if not url:
        return jsonify({'error': 'URL is required'}), 400
        
    success = DBManager.add_malicious_url(url, reason, "manual")
    
    if success:
        return jsonify({'status': 'success', 'message': 'Domain added to restricted list'}), 201
    else:
        return jsonify({'status': 'warning', 'message': 'Domain already exists in database'}), 200

@bp.route('/api/malicious/delete/<int:site_id>', methods=['DELETE'])
@jwt_required()
def delete_malicious(site_id):
    site = MaliciousSite.query.get(site_id)
    if not site:
        return jsonify({'status': 'error', 'message': 'Domain not found'}), 404
        
    db.session.delete(site)
    db.session.commit()
    return jsonify({'status': 'success', 'message': 'Domain removed from restricted list'}), 200