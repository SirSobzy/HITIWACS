from app import create_app, db
from app.models import TrafficLog

app = create_app()
with app.app_context():
    count = TrafficLog.query.count()
    print(f"Total traffic logs: {count}")
    if count > 0:
        last_log = TrafficLog.query.order_by(TrafficLog.id.desc()).first()
        print(f"Last log: {last_log.to_dict()}")
