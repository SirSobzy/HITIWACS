from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.models import BlockedRequest, User
from app import db
from datetime import datetime, timedelta
from urllib.parse import urlparse

bp = Blueprint('blocked_access', __name__)

@bp.route('/blocked-access/list', methods=['GET'])
@jwt_required()
def get_blocked_access():
    try:
        current_user = User.query.filter_by(username=get_jwt_identity()).first()
        if not current_user:
            return jsonify({'error': 'User not found'}), 404
            
        # Check if user is admin
        if not current_user.is_admin:
            return jsonify({'error': 'Unauthorized access'}), 403
            
        # Get query parameters
        limit = request.args.get('limit', 100, type=int)
        offset = request.args.get('offset', 0, type=int)
        
        # Query blocked requests
        blocked_requests = BlockedRequest.query.order_by(
            BlockedRequest.timestamp.desc()
        ).limit(limit).offset(offset).all()
        
        # Format results
        results = []
        for blocked in blocked_requests:
            results.append({
                'id': blocked.id,
                'url': blocked.url,
                'ip_address': blocked.ip_address,
                'user_agent': blocked.user_agent,
                'timestamp': blocked.timestamp.isoformat(),
                'reason': blocked.reason
            })
        
        # Get total count
        total_count = BlockedRequest.query.count()
        
        return jsonify({
            'status': 'success',
            'blocked_requests': results,
            'total': total_count,
            'limit': limit,
            'offset': offset
        }), 200
        
    except Exception as e:
        return jsonify({
            'status': 'error',
            'message': str(e)
        }), 500
        
@bp.route('/blocked-access/stats', methods=['GET'])
@jwt_required()
def get_blocked_access_stats():
    try:
        current_user = User.query.filter_by(username=get_jwt_identity()).first()
        if not current_user:
            return jsonify({'error': 'User not found'}), 404
            
        # Check if user is admin
        if not current_user.is_admin:
            return jsonify({'error': 'Unauthorized access'}), 403
        
        # Get stats for the past 7 days
        seven_days_ago = datetime.utcnow() - timedelta(days=7)
        
        # Count attempts by day
        attempts_by_day = db.session.query(
            db.func.date(BlockedRequest.timestamp).label('date'),
            db.func.count(BlockedRequest.id).label('count')
        ).filter(
            BlockedRequest.timestamp >= seven_days_ago
        ).group_by(
            db.func.date(BlockedRequest.timestamp)
        ).all()
        
        # Format results for past 7 days (fill in missing days with 0)
        days_data = []
        for i in range(7):
            day = (datetime.utcnow() - timedelta(days=i)).date()
            # Find count for this day, or default to 0
            count = 0
            for attempt_day, attempt_count in attempts_by_day:
                if hasattr(attempt_day, 'date'):
                    attempt_day = attempt_day.date()
                if attempt_day == day:
                    count = attempt_count
                    break
            days_data.append({
                'date': day.isoformat(),
                'count': count
            })
        
        # Get total counts
        total_blocked = BlockedRequest.query.count()
        today_blocked = BlockedRequest.query.filter(
            BlockedRequest.timestamp >= datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
        ).count()
        
        # Get counts by browser
        browser_counts = []
        # We'll extract browser info from user agent string on the server side
        # In a real implementation, this would be done with a proper user agent parser
        # For demonstration, we'll check for common browser strings
        for browser in ['Firefox', 'Chrome', 'Safari', 'Edge', 'MSIE', 'Opera']:
            count = BlockedRequest.query.filter(
                BlockedRequest.user_agent.ilike(f'%{browser}%')
            ).count()
            if count > 0:
                browser_counts.append({
                    'browser': browser,
                    'count': count
                })
        
        # Get most blocked domains
        top_domains = []
        # In a real implementation, this would extract the domain from the URL
        # For demonstration, we'll just group by URL
        domain_results = db.session.query(
            BlockedRequest.url,
            db.func.count(BlockedRequest.id).label('count')
        ).group_by(
            BlockedRequest.url
        ).order_by(
            db.func.count(BlockedRequest.id).desc()
        ).limit(10).all()
        
        for url, count in domain_results:
            try:
                domain = urlparse(url).netloc
                if domain:
                    top_domains.append({
                        'domain': domain,
                        'count': count
                    })
            except:
                # Skip invalid URLs
                pass
        
        return jsonify({
            'status': 'success',
            'stats': {
                'total_blocked': total_blocked,
                'today_blocked': today_blocked,
                'days_data': days_data,
                'browser_counts': browser_counts,
                'top_domains': top_domains
            }
        }), 200
        
    except Exception as e:
        return jsonify({
            'status': 'error',
            'message': str(e)
        }), 500

@bp.route('/dashboard/recent-blocked', methods=['GET'])
@jwt_required()
def get_recent_blocked():
    try:
        current_user = User.query.filter_by(username=get_jwt_identity()).first()
        if not current_user:
            return jsonify({'error': 'User not found'}), 404
        
        # Get recent blocked requests
        recent_blocked = BlockedRequest.query.order_by(
            BlockedRequest.timestamp.desc()
        ).limit(5).all()
        
        # Format results
        results = []
        for blocked in recent_blocked:
            results.append({
                'id': blocked.id,
                'url': blocked.url,
                'ip_address': blocked.ip_address,
                'user_agent': blocked.user_agent,
                'timestamp': blocked.timestamp.isoformat(),
                'reason': blocked.reason
            })
        
        return jsonify({
            'status': 'success',
            'recent_blocked': results
        }), 200
        
    except Exception as e:
        return jsonify({
            'status': 'error',
            'message': str(e)
        }), 500
@bp.route('/blocked-page', methods=['GET'])
def show_blocked_page():
    from flask import request
    url = request.args.get('url', 'Unknown')
    reason = request.args.get('reason', 'Access restricted by administrator')
    category = request.args.get('category', 'Restricted')
    
    return f"""<!DOCTYPE html>
    <html>
    <head>
        <title>Access Blocked</title>
        <style>
            body {{
                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
                background-color: #000000;
                margin: 0;
                display: flex;
                align-items: center;
                justify-content: center;
                height: 100vh;
                color: #ffffff;
            }}
            .card {{
                background-color: #ffffff;
                border-radius: 12px;
                padding: 48px;
                width: 580px;
                box-shadow: 0 20px 60px rgba(255, 255, 255, 0.1);
                text-align: center;
                color: #000000;
            }}
            .icon {{
                width: 64px;
                height: 64px;
                margin: 0 auto 24px;
                border: 4px solid #000000;
                border-radius: 50%;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 40px;
                font-weight: bold;
            }}
            h1 {{
                font-size: 32px;
                font-weight: 700;
                margin: 0 0 16px;
                letter-spacing: -0.5px;
            }}
            .description {{
                color: #666666;
                font-size: 16px;
                margin-bottom: 24px;
                line-height: 1.5;
            }}
            .reason-box {{
                text-align: left;
                background-color: #f5f5f5;
                border-left: 4px solid #000000;
                padding: 20px;
                margin-top: 32px;
                font-size: 14px;
            }}
            .reason-label {{
                font-weight: bold;
                text-transform: uppercase;
                font-size: 11px;
                letter-spacing: 1px;
                color: #999999;
                margin-bottom: 8px;
            }}
            .reason-value {{
                font-size: 15px;
                margin-bottom: 12px;
                color: #000000;
                font-weight: 500;
            }}
            .url {{
                font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace;
                color: #666666;
                font-size: 13px;
                word-break: break-all;
            }}
            .ai-badge {{
                display: inline-block;
                background-color: #000000;
                color: #ffffff;
                padding: 4px 12px;
                font-size: 11px;
                font-weight: bold;
                text-transform: uppercase;
                border-radius: 4px;
                margin-bottom: 16px;
            }}
        </style>
    </head>
    <body>
        <div class="card">
            <div class="icon">/</div>
            <div class="ai-badge">{category}</div>
            <h1>Access Blocked</h1>
            <p class="description">We're protecting you from a potentially harmful or restricted site. Academic policy is being enforced by HIT-IWACS.</p>
            
            <div class="reason-box">
                <div class="reason-label">Reason</div>
                <div class="reason-value">{reason}</div>
                <div class="reason-label">Requested URL</div>
                <div class="url">{url}</div>
            </div>
        </div>
    </body>
    </html>"""

