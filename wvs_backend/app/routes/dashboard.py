# wvs_backend/app/routes/dashboard.py

from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.models import User, MaliciousSite, BlockedRequest, TrafficLog, GlobalSetting
from app import db
from sqlalchemy import func, desc, and_, text
from datetime import datetime, timedelta
import json

bp = Blueprint('dashboard', __name__)

@bp.route('/health', methods=['GET'])
def health_check():
    return jsonify({'status': 'online', 'timestamp': datetime.utcnow().isoformat()}), 200

@bp.route('/api/dashboard/stats', methods=['GET'])
@jwt_required()
def get_dashboard_stats():
    try:
        # 1. Bandwidth Stats
        total_bytes_sent = db.session.query(func.sum(TrafficLog.bytes_sent)).scalar() or 0
        total_bytes_received = db.session.query(func.sum(TrafficLog.bytes_received)).scalar() or 0
        total_bytes_saved = db.session.query(func.sum(TrafficLog.bytes_saved)).scalar() or 0
        
        # 2. Blocked Stats
        blocked_sites_count = MaliciousSite.query.count()
        total_blocked_requests = TrafficLog.query.filter_by(action='Blocked').count()
        
        # 3. Today's stats
        today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
        today_blocked_attempts = TrafficLog.query.filter(
            and_(TrafficLog.timestamp >= today_start, TrafficLog.action == 'Blocked')
        ).count()
        
        today_traffic_count = TrafficLog.query.filter(TrafficLog.timestamp >= today_start).count()
        
        # 4. Traffic Distribution (Category)
        categories = db.session.query(
            TrafficLog.category, func.count(TrafficLog.id)
        ).group_by(TrafficLog.category).all()
        
        vulnerability_types = [
            {'name': (cat if cat else 'General'), 'value': count} for cat, count in categories
        ]
        
        # 5. Activity by day (last 7 days)
        seven_days_ago = datetime.utcnow() - timedelta(days=7)
        date_list = [(datetime.utcnow() - timedelta(days=i)).strftime('%Y-%m-%d') for i in range(7)]
        date_list.reverse()
        
        scans_by_day = [{'date': d, 'scans': 0, 'vulnerabilities': 0} for d in date_list]
        
        traffic_counts = db.session.query(
            func.date(TrafficLog.timestamp).label('date'),
            func.count(TrafficLog.id).label('count')
        ).filter(TrafficLog.timestamp >= seven_days_ago).group_by(func.date(TrafficLog.timestamp)).all()
        
        blocked_counts = db.session.query(
            func.date(TrafficLog.timestamp).label('date'),
            func.count(TrafficLog.id).label('count')
        ).filter(
            and_(TrafficLog.timestamp >= seven_days_ago, TrafficLog.action == 'Blocked')
        ).group_by(func.date(TrafficLog.timestamp)).all()
        
        for date_obj, count in traffic_counts:
            date_str = str(date_obj)
            for day in scans_by_day:
                if day['date'] == date_str:
                    day['scans'] = count
        
        for date_obj, count in blocked_counts:
            date_str = str(date_obj)
            for day in scans_by_day:
                if day['date'] == date_str:
                    day['vulnerabilities'] = count
        
        # 6. Blocked Attempts Trend
        blocked_attempts_by_day = [{'date': d, 'count': 0} for d in date_list]
        for date_obj, count in blocked_counts:
            date_str = str(date_obj)
            for day in blocked_attempts_by_day:
                if day['date'] == date_str:
                    day['count'] = count

        stats = {
            'totalScans': TrafficLog.query.count(),
            'vulnerableScans': total_blocked_requests,
            'blockedSites': blocked_sites_count,
            'bandwidth': {
                'totalSent': int(total_bytes_sent),
                'totalReceived': int(total_bytes_received),
                'totalSaved': int(total_bytes_saved)
            },
            'today': {
                'scans': today_traffic_count,
                'vulnerabilities': today_blocked_attempts,
                'blockedAttempts': today_blocked_attempts
            },
            'vulnerabilityTypes': vulnerability_types,
            'scansByDay': scans_by_day,
            'blockedAttemptsByDay': blocked_attempts_by_day
        }
        
        return jsonify({'status': 'success', 'stats': stats}), 200
        
    except Exception as e:
        return jsonify({'status': 'error', 'message': str(e)}), 500

@bp.route('/api/dashboard/traffic', methods=['GET'])
@jwt_required()
def get_traffic_logs():
    try:
        logs = TrafficLog.query.order_by(TrafficLog.timestamp.desc()).limit(100).all()
        return jsonify({
            'status': 'success',
            'logs': [log.to_dict() for log in logs]
        }), 200
    except Exception as e:
        return jsonify({'status': 'error', 'message': str(e)}), 500

@bp.route('/api/dashboard/blocked', methods=['GET'])
@jwt_required()
def get_blocked_logs():
    try:
        logs = BlockedRequest.query.order_by(BlockedRequest.timestamp.desc()).limit(100).all()
        return jsonify({
            'status': 'success',
            'logs': [log.to_dict() for log in logs]
        }), 200
    except Exception as e:
        return jsonify({'status': 'error', 'message': str(e)}), 500

@bp.route('/api/dashboard/analytics', methods=['GET'])
@jwt_required()
def get_analytics():
    try:
        categories = db.session.query(
            TrafficLog.category, func.count(TrafficLog.id)
        ).group_by(TrafficLog.category).all()
        
        data = [
            {'name': (cat if cat else 'General'), 'value': count} for cat, count in categories
        ]
        
        return jsonify({
            'status': 'success',
            'analytics': data
        }), 200
    except Exception as e:
        return jsonify({'status': 'error', 'message': str(e)}), 500

@bp.route('/api/dashboard/settings', methods=['GET'])
@jwt_required()
def get_settings():
    try:
        settings = GlobalSetting.query.all()
        return jsonify({
            'status': 'success',
            'settings': {s.key: s.value for s in settings}
        }), 200
    except Exception as e:
        return jsonify({'status': 'error', 'message': str(e)}), 500

@bp.route('/api/dashboard/settings', methods=['POST'])
@jwt_required()
def update_settings():
    try:
        data = request.json
        if not data:
            return jsonify({'status': 'error', 'message': 'No data provided'}), 400
            
        for key, value in data.items():
            setting = GlobalSetting.query.filter_by(key=key).first()
            if setting:
                setting.value = str(value).lower() if isinstance(value, bool) else str(value)
            else:
                setting = GlobalSetting(key=key, value=str(value))
                db.session.add(setting)
        
        db.session.commit()
        return jsonify({'status': 'success', 'message': 'Settings updated successfully'}), 200
    except Exception as e:
        return jsonify({'status': 'error', 'message': str(e)}), 500

@bp.route('/api/reports/export', methods=['GET'])
@jwt_required()
def export_report():
    import csv
    from io import StringIO
    from flask import make_response
    
    try:
        logs = BlockedRequest.query.order_by(BlockedRequest.timestamp.desc()).all()
        
        si = StringIO()
        cw = csv.writer(si)
        cw.writerow(['ID', 'URL', 'IP Address', 'Category', 'Reason', 'Timestamp'])
        
        for log in logs:
            formatted_ts = log.timestamp.strftime('%Y-%m-%d %H:%M:%S') if log.timestamp else 'N/A'
            cw.writerow([log.id, log.url, log.ip_address, log.category, log.reason, formatted_ts])
            
        output = make_response(si.getvalue())
        output.headers["Content-Disposition"] = f"attachment; filename=iwacs_audit_report_{datetime.now().strftime('%Y%m%d')}.csv"
        output.headers["Content-type"] = "text/csv"
        return output
    except Exception as e:
        return jsonify({'status': 'error', 'message': str(e)}), 500
@bp.route('/blocked', methods=['GET'])
def visual_block_page():
    url = request.args.get('url', 'Unknown')
    reason = request.args.get('reason', 'Policy Violation')
    category = request.args.get('category', 'Non-Academic')
    
    return f"""
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Access Restricted | IWACS</title>
        <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;600;900&display=swap" rel="stylesheet">
        <style>
            :root {{
                --bg: #000000;
                --card: #0a0a0a;
                --text: #ffffff;
                --accent: #ff0033;
                --gray: #666666;
            }}
            * {{ margin: 0; padding: 0; box-sizing: border-box; }}
            body {{
                font-family: 'Outfit', sans-serif;
                background-color: var(--bg);
                color: var(--text);
                height: 100vh;
                display: flex;
                align-items: center;
                justify-content: center;
                overflow: hidden;
            }}
            .container {{
                max-width: 600px;
                width: 90%;
                text-align: center;
                padding: 4rem;
                background: var(--card);
                border: 1px solid #1a1a1a;
                border-radius: 4rem;
                box-shadow: 0 40px 100px rgba(255, 0, 51, 0.1);
                position: relative;
            }}
            .logo {{
                font-size: 0.8rem;
                font-weight: 900;
                text-transform: uppercase;
                letter-spacing: 0.5em;
                color: var(--gray);
                margin-bottom: 2rem;
            }}
            .icon {{
                width: 80px;
                height: 80px;
                background: var(--accent);
                border-radius: 2rem;
                margin: 0 auto 2.5rem;
                display: flex;
                align-items: center;
                justify-content: center;
                animation: pulse 2s infinite;
            }}
            h1 {{
                font-size: 3.5rem;
                font-weight: 900;
                letter-spacing: -0.05em;
                text-transform: uppercase;
                margin-bottom: 1rem;
                line-height: 1;
            }}
            p {{
                font-size: 1.1rem;
                color: var(--gray);
                margin-bottom: 3rem;
                line-height: 1.6;
            }}
            .details {{
                text-align: left;
                background: #111;
                padding: 2.5rem;
                border-radius: 2.5rem;
                margin-bottom: 3rem;
            }}
            .detail-item {{
                margin-bottom: 1.5rem;
            }}
            .detail-item:last-child {{ margin-bottom: 0; }}
            .label {{
                font-size: 0.7rem;
                font-weight: 900;
                text-transform: uppercase;
                letter-spacing: 0.2em;
                color: var(--accent);
                display: block;
                margin-bottom: 0.5rem;
            }}
            .value {{
                font-size: 1rem;
                font-weight: 600;
                word-break: break-all;
                color: #eee;
            }}
            .footer {{
                font-size: 0.7rem;
                font-weight: 600;
                color: #333;
                text-transform: uppercase;
                letter-spacing: 0.3em;
            }}
            @keyframes pulse {{
                0% {{ box-shadow: 0 0 0 0 rgba(255, 0, 51, 0.4); }}
                70% {{ box-shadow: 0 0 0 20px rgba(255, 0, 51, 0); }}
                100% {{ box-shadow: 0 0 0 0 rgba(255, 0, 51, 0); }}
            }}
        </style>
    </head>
    <body>
        <div class="container">
            <div class="logo">HIT IWACS Governance</div>
            <div class="icon">
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                    <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                </svg>
            </div>
            <h1>Access<br>Restricted</h1>
            <p>Your request has been intercepted and terminated by the Intelligent Web Access Control System.</p>
            
            <div class="details">
                <div class="detail-item">
                    <span class="label">Target Domain</span>
                    <span class="value">{url}</span>
                </div>
                <div class="detail-item">
                    <span class="label">AI Classification</span>
                    <span class="value">{category}</span>
                </div>
                <div class="detail-item">
                    <span class="label">Policy Reason</span>
                    <span class="value">{reason}</span>
                </div>
            </div>
            
            <div class="footer">Institutional Security Enforcement Active</div>
        </div>
    </body>
    </html>
    """

