from flask import Flask, request, jsonify, g
from flask_cors import CORS
import bcrypt
import jwt
import os
from datetime import datetime, timedelta
import pandas as pd
import sqlite3
from functools import wraps
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)
CORS(app)

DB_PATH = os.getenv("SQLITE_DB_PATH", "leads.db")

def dict_factory(cursor, row):
    return {col[0]: row[idx] for idx, col in enumerate(cursor.description)}

def get_db():
    if 'db' not in g:
        g.db = sqlite3.connect(DB_PATH)
        g.db.row_factory = dict_factory
    return g.db

@app.teardown_appcontext
def teardown_db(exception):
    db = g.pop('db', None)
    if db is not None:
        db.close()

def init_db():
    """Initializes the database schema if it doesn't exist."""
    schema_path = os.path.join(os.path.dirname(__file__), "schema.sql")
    if os.path.exists(schema_path):
        conn = sqlite3.connect(DB_PATH)
        try:
            with open(schema_path, "r") as f:
                schema_sql = f.read()
            conn.executescript(schema_sql)
            conn.commit()
            print("Database initialized successfully.")
        except Exception as e:
            print(f"Error initializing database: {e}")
        finally:
            conn.close()

# Initialize DB on startup
init_db()

@app.route("/register", methods=["POST"])
def register():
    db = get_db()
    cursor = db.cursor()
    data = request.json
    username = data.get("username")
    password = data.get("password")

    hashed = bcrypt.hashpw(
        password.encode("utf-8"),
        bcrypt.gensalt()
    ).decode("utf-8")

    query = """
        INSERT INTO users(username, password)
        VALUES(?, ?)
    """

    try:
        cursor.execute(
            query,
            (username, hashed)
        )
        db.commit()
    except sqlite3.IntegrityError:
        return jsonify({"error": "Username already exists"}), 400
    except Exception as e:
        return jsonify({"error": f"Database error: {e}"}), 500

    return jsonify({
        "message": "User Registered"
    })

@app.route("/login", methods=["POST"])
def login():
    db = get_db()
    cursor = db.cursor()
    data = request.json
    username = data.get("username")
    password = data.get("password")

    query = """
        SELECT * FROM users
        WHERE username=?
    """

    cursor.execute(query, (username,))
    user = cursor.fetchone()

    if not user:
        return jsonify({
            "error": "User not found"
        }), 404

    user_password = user["password"]
    if isinstance(user_password, bytes):
        user_password = user_password.decode("utf-8")

    if bcrypt.checkpw(
        password.encode("utf-8"),
        user_password.encode("utf-8")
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
            # Handle Bearer prefix if present
            if token.startswith("Bearer "):
                token = token.split(" ")[1]
            jwt.decode(
                token,
                os.getenv("JWT_SECRET", "your-secret-key"),
                algorithms=["HS256"]
            )
        except Exception:
            return jsonify({
                "error": "Invalid Token"
            }), 401

        return f(*args, **kwargs)

    return decorated

@app.route("/leads", methods=["GET", "POST"])
@token_required
def leads():
    db = get_db()
    cursor = db.cursor()
    if request.method == "POST":
        data = request.json
        name = data.get("name")
        phone = data.get("phone")
        source = data.get("source")
        notes = data.get("notes")

        query = """
            INSERT INTO leads(name, phone, source, notes)
            VALUES(?, ?, ?, ?)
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
    db = get_db()
    cursor = db.cursor()
    start = request.args.get("start")
    end = request.args.get("end")

    query = """
        SELECT * FROM leads
        WHERE DATE(created_at)
        BETWEEN ? AND ?
    """

    cursor.execute(query, (start, end))
    data = cursor.fetchall()

    return jsonify(data)

@app.route("/export-excel", methods=["GET"])
@token_required
def export_excel():
    db = get_db()
    cursor = db.cursor()
    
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
    db = get_db()
    cursor = db.cursor()
    
    data = request.json
    status = data.get("status")

    query = """
        UPDATE leads
        SET status=?
        WHERE id=?
    """

    cursor.execute(query, (status, id))
    db.commit()

    return jsonify({
        "message": "Status updated successfully"
    })

@app.route("/delete-lead/<int:id>", methods=["DELETE"])
@token_required
def delete_lead(id):
    db = get_db()
    cursor = db.cursor()
    
    query = """
        DELETE FROM leads
        WHERE id=?
    """

    cursor.execute(query, (id,))
    db.commit()

    return jsonify({
        "message": "Lead deleted successfully"
    })

@app.route("/health", methods=["GET"])
def health():
    try:
        db = get_db()
        db.execute("SELECT 1")
        db_status = "connected"
    except Exception:
        db_status = "disconnected"
    return jsonify({
        "status": "healthy",
        "database": db_status
    })

if __name__ == "__main__":
    app.run(debug=True, port=5000)

