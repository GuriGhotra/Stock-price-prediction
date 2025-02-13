from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()

class User(db.Model):
    __tablename__ = 'users' # Name of the tbale created in the db

    # Matching existing PostgreSQL table columns
    id = db.Column(db.Integer, primary_key=True)
    uid = db.Column(db.String(120), unique=True)
    name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    photo_url = db.Column(db.String(500))
    provider = db.Column(db.String(50))

    def to_dict(self):
        # Converting user object to dictionary

        return {
            'id': self.id,
            'uid': self.uid,
            'name': self.name,
            'email': self.email,
            'photo_url': self.photo_url,
            'provider': self.provider
        }
