from app import db, create_app
from app.models import GlobalSetting

app = create_app()
with app.app_context():
    # Initialize default settings
    defaults = [
        ('block_non_academic', 'true', 'Block non-academic content globally'),
        ('strict_mode', 'false', 'Strict academic enforcement (no exceptions)'),
        ('log_all_traffic', 'true', 'Log all allowed and blocked traffic'),
        ('bandwidth_limit', '0', 'Bandwidth limit per user (0 = unlimited)'),
        ('social_media_block', 'true', 'Explicitly block social media domains'),
        ('streaming_block', 'true', 'Explicitly block video streaming services')
    ]
    
    for key, val, desc in defaults:
        existing = GlobalSetting.query.filter_by(key=key).first()
        if not existing:
            setting = GlobalSetting(key=key, value=val, description=desc)
            db.session.add(setting)
            print(f"Added setting: {key}")
        else:
            print(f"Setting exists: {key}")
            
    db.session.commit()
    print("Database initialization complete.")