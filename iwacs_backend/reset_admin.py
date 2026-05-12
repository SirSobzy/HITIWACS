from app import create_app, db
from app.models import User

app = create_app()
with app.app_context():
    u = User.query.filter_by(username='admin').first()
    if u:
        u.set_password('password')
        db.session.commit()
        print('Admin password set to "password"')
    else:
        print('Admin user not found')
