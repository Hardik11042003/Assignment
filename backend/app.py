from flask import Flask, request, jsonify
from flask_cors import CORS
import bcrypt
import jwt
import os
from datetime import datetime, timedelta
import pandas as pd
import mysql.connector
from functools import wraps
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)
CORS(app)

# Database configuration with error handling
try:
    db = mysql.connector.connect(
        host=os.getenv("DB_HOST", "localhost"),
        user=os.getenv("DB_USER", "root"),
        password=os.getenv("DB_PASSWORD", ""),
        database=os.getenv("DB_NAME", "leads_db")
    )
    cursor = db.cursor(dictionary=True)
    print("Database connected successfully")
except Exception as e:
    print(f"Database connection error: {e}")
    db = None
    cursor = None

@app.route("/register", methods=["POST"])
def register():
    if not db or not cursor:
        return jsonify({"error": "Database not connected. Check DB credentials in backend/.env"}), 500
    data = request.json
    username = data.get("username")
    password = data.get("password")

    hashed = bcrypt.hashpw(
        password.encode("utf-8"),
        bcrypt.gensalt()
    )

    query = """
        INSERT INTO users(username, password)
        VALUES(%s, %s)
    """

    cursor.execute(
        query,
        (username, hashed)
    )

    db.commit()

    return jsonify({
        "message": "User Registered"
    })

@app.route("/login", methods=["POST"])
def login():
    if not db or not cursor:
        return jsonify({"error": "Database not connected. Check DB credentials in backend/.env"}), 500
    data = request.json
    username = data.get("username")
    password = data.get("password")

    query = """
        SELECT * FROM users
        WHERE username=%s
    """

    cursor.execute(query, (username,))
    user = cursor.fetchone()

    if not user:
        return jsonify({
            "error": "User not found"
        }), 404

    if bcrypt.checkpw(
        password.encode("utf-8"),
        user["password"].encode("utf-8")
    ):

        token = jwt.encode({
            "id": user["id"],
            "exp": datetime.utcnow() + timedelta(days=1)
        },
        os.getenv("JWT_SECRET", "your-secret-key"),
        algorithm="HS256")

        return jsonify({
            "token": token
        })

    return jsonify({
        "error": "Invalid password"
    }), 401

def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = request.headers.get("Authorization")

        if not token:
            return jsonify({
                "error": "Token Missing"
            }), 401

        try:
            jwt.decode(
                token,
                os.getenv("JWT_SECRET", "your-secret-key"),
                algorithms=["HS256"]
            )
        except:
            return jsonify({
                "error": "Invalid Token"
            }), 401

        return f(*args, **kwargs)

    return decorated

@app.route("/leads", methods=["GET", "POST"])
@token_required
def leads():
    if not db or not cursor:
        return jsonify({"error": "Database not connected. Check DB credentials in backend/.env"}), 500
    if request.method == "POST":
        data = request.json
        name = data.get("name")
        phone = data.get("phone")
        source = data.get("source")
        notes = data.get("notes")

        query = """
            INSERT INTO leads(name, phone, source, notes)
            VALUES(%s, %s, %s, %s)
        """

        cursor.execute(query, (name, phone, source, notes))
        db.commit()

        return jsonify({
            "message": "Lead added successfully"
        })
    
    # GET method - retrieve all leads
    cursor.execute("SELECT * FROM leads")
    data = cursor.fetchall()
    return jsonify(data)

@app.route("/filter-leads", methods=["GET"])
@token_required
def filter_leads():
    if not db or not cursor:
        return jsonify({"error": "Database not connected. Check DB credentials in backend/.env"}), 500
    start = request.args.get("start")
    end = request.args.get("end")

    query = """
        SELECT * FROM leads
        WHERE DATE(created_at)
        BETWEEN %s AND %s
    """

    cursor.execute(query, (start, end))
    data = cursor.fetchall()

    return jsonify(data)

@app.route("/export-excel", methods=["GET"])
@token_required
def export_excel():
    if not db or not cursor:
        return jsonify({"error": "Database not connected"}), 500
    
    cursor.execute("SELECT * FROM leads")
    data = cursor.fetchall()

    df = pd.DataFrame(data)
    file_name = "leads.xlsx"
    df.to_excel(file_name, index=False)

    return jsonify({
        "message": "Excel Exported"
    })

@app.route("/update-status/<int:id>", methods=["PUT"])
@token_required
def update_status(id):
    if not db or not cursor:
        return jsonify({"error": "Database not connected"}), 500
    
    data = request.json
    status = data.get("status")

    query = """
        UPDATE leads
        SET status=%s
        WHERE id=%s
    """

    cursor.execute(query, (status, id))
    db.commit()

    return jsonify({
        "message": "Status updated successfully"
    })

@app.route("/delete-lead/<int:id>", methods=["DELETE"])
@token_required
def delete_lead(id):
    if not db or not cursor:
        return jsonify({"error": "Database not connected"}), 500
    
    query = """
        DELETE FROM leads
        WHERE id=%s
    """

    cursor.execute(query, (id,))
    db.commit()

    return jsonify({
        "message": "Lead deleted successfully"
    })

@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "healthy",
        "database": "connected" if db else "disconnected"
    })

if __name__ == "__main__":
    app.run(debug=True, port=5000)
