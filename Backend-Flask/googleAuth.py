from flask import Flask, redirect, request, send_from_directory,session, jsonify, url_for, Blueprint
from flask_cors import CORS
from oauthlib.oauth2 import WebApplicationClient
import requests
import os
import psycopg2
from psycopg2 import sql
from dotenv import load_dotenv
import json
from database import db, User # importing db and user model
from fetchStocks import stock_routes
from financials_route import financial_routes
from trending_routes import trending_routes
from prediction_model import prediction_model
from topEarners import top_earners_routes
from top_losers import top_losers_routes

load_dotenv()

os.environ['OAUTHLIB_INSECURE_TRANSPORT'] = '1'  # allows OAuth without HTTPS



app = Flask(__name__, static_folder='../dist')

app.register_blueprint(financial_routes)
app.register_blueprint(trending_routes)
app.register_blueprint(prediction_model)
app.register_blueprint(top_earners_routes)
app.register_blueprint(top_losers_routes) 


# Serve frontend static files
@app.route('/', defaults={'path': ''})
@app.route('/<path:path>')
def serve(path):
    if path and os.path.exists(os.path.join(app.static_folder, path)):
        return send_from_directory(app.static_folder, path)
    return send_from_directory(app.static_folder, 'index.html')


CORS(app, supports_credentials=True, resources={
    r"/*": {
        "origins": ["http://localhost:5173","http://localhost:5174",
                    "http://127.0.0.1:5174", "http://127.0.0.1:5173","https://stockseer-8b2de52a533a.herokuapp.com", "http://127.0.0.1:5000"],
        "methods": ["GET", "POST", "OPTIONS"],
        "allow_headers": ["Content-Type"],
        "supports_credentials": True
    }
}) # Allow cross origins requests

app.register_blueprint(stock_routes)

app.secret_key = os.urandom(24)  # generate random 24-byte key

# OAuth Setup
GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_KEY")
GOOGLE_CLIENT_SECRET = os.getenv("GOOGLE_SECRET_KEY")
GOOGLE_DISCOVERY_URL = "https://accounts.google.com/.well-known/openid-configuration"

client = WebApplicationClient(GOOGLE_CLIENT_ID)

# Database setup
database_url = os.getenv('DATABASE_URL', 'postgresql://postgres:Singhgurwinder1#@localhost:5432/seer_users?sslmode=disable')
if database_url.startswith('postgres://'):
    database_url = database_url.replace('postgres://', 'postgresql://', 1)

app.config['SQLALCHEMY_DATABASE_URI'] = database_url
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
db.init_app(app)


# Fetch Google OAuth config
def get_google_provider_cfg():
    try:
        return requests.get(GOOGLE_DISCOVERY_URL).json()
    except Exception as e:
        print(f"Error fetching Google config: {str(e)}")
        return None


# PostgreSQL Config 

def get_db_connection():
    try:
        conn = psycopg2.connect(
            host = "localhost",
            database = "seer_users", # Database name
            user = "postgres", # postgreSql username
            password = os.getenv("DB_PASSWORD"), # PostgreSql password
            port = "5432",
            sslmode = "disable"
        )
        return conn
    except psycopg2.Error as e:
        print(f"Database connection error: {e}")
        raise



## References  - Below code was completed with the help of this guide https://medium.com/@miracyuzakli/user-login-and-registration-with-flask-and-google-oauth-2-0-6f5aee1b64ad


# Route to initiate Google Login
@app.route("/login/google")
def google_login():
    google_provider_cfg = get_google_provider_cfg()
    authorization_endpoint = google_provider_cfg["authorization_endpoint"]

    # Preparing the request URI for Google OAuth
    # request for Google Login and provide scope that lets to retrieive user profile

    request_uri = client.prepare_request_uri(
        authorization_endpoint,
        redirect_uri = "http://127.0.0.1:5000/login/google/callback",
        scope = ["openid", "email", "profile"],
    )

    return redirect(request_uri)


@app.route("/login/google/callback")
def callback():
    try:
        # Get authorization code from Google
        code = request.args.get("code")
        if not code:
            print("No code received from Google")
            return jsonify({"success": False, "message": "No authorization code received"})

        # Fetch token endpoint
        google_provider_cfg = get_google_provider_cfg()
        token_endpoint = google_provider_cfg["token_endpoint"]


        # Define the correct redirect URL based on environment
        if app.debug:
            redirect_url = request.base_url
        else:
            redirect_url = "https://stockseer-8b2de52a533a.herokuapp.com/login/google/callback"

        # Handle the authorization respons
        auth_response = request.url
        if not app.debug:
            # Ensuring the URL uses HTTPS in production
            auth_response = auth_response.replace('http://', 'https://')

        # Get tokens
        token_url, headers, body = client.prepare_token_request(
            token_endpoint,
            authorization_response=auth_response,
            redirect_url=redirect_url,
            code=code
            )

        print("Token request details:", {
            "url": token_url,
            "headers": headers,
            "body": body
        })

        token_response = requests.post(
            token_url,
            headers=headers,
            data=body,
            auth= (GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET),
        )

        print("Token response:", token_response.json())

        # Parse the tokens
        client.parse_request_body_response(json.dumps(token_response.json()))

        # Get user info from Google
        userinfo_endpoint = google_provider_cfg["userinfo_endpoint"]
        uri,headers,body = client.add_token(userinfo_endpoint)
        userinfo_response = requests.get(uri,headers=headers, data=body)

        print("User info response:", userinfo_response.json())

        if userinfo_response.json().get("email_verified"):
            unique_id = userinfo_response.json()["sub"]
            users_email = userinfo_response.json()["email"]
            picture = userinfo_response.json()["picture"]
            users_name = userinfo_response.json()["given_name"]


            # Check if user exists
            user = User.query.filter_by(uid=unique_id).first()

            if user is None:
                #Creating new user
                user = User(
                    uid = unique_id,
                    name = users_name,
                    email = users_email,
                    photo_url = picture,
                    provider = 'google'
                )

                db.session.add(user)
            else:
                # Updating existing user
                user.name = users_name
                user.email = users_email
                user.photo_url = picture

            db.session.commit()

            # Set user session 
            session['user_id'] = user.id            

            # Redirecting to the home page
            return redirect("/home")

            # if user not verified
        return redirect("/") 

    except Exception as e:
        print(f"Detailed error in callback: {str(e)}")
        return redirect("/") # redirecting to landing page on error
    
@app.route("/logout")
def logout():
    session.clear()
    return jsonify({"Success": True, "message": "Logged out successfully"})


# Guest log in

@app.route("/login/guest", methods=["POST"])
def guest_login():
    try:
        guest_id = request.json.get("guest_id")
        if not guest_id:
            return jsonify({"success": False, "message": "Guest ID required"}), 400

        # Create guest user using SQLAlchemy
        guest_user = User(
            uid=guest_id,
            name="Guest",
            email=f"{guest_id}@guest.local",  # Placeholder email
            provider="guest"
        )
        
        db.session.add(guest_user)
        db.session.commit()

        # Set session
        session['user_id'] = guest_user.id

        return jsonify({
            "success": True,
            "user": guest_user.to_dict()
        }), 201

    except Exception as e:
        db.session.rollback()
        print(f"Error in guest login: {str(e)}")
        return jsonify({"success": False, "message": "Failed to create guest account"}), 400



# Route to fetch user data
@app.route("/user")
def get_user():
    if 'user_id' in session:
        user = User.query.get(session['user_id'])
        if user:
            return jsonify({"success":True, "user": user.to_dict()})
    return jsonify({"success": False, "message": "Not logged in"}), 401



if __name__ == "__main__":
    with app.app_context():
        db.create_all()
    app.run(debug=True, port=5000)  # Remove ssl_context




