from flask import Blueprint, jsonify
import os
import requests
from dotenv import load_dotenv
from tensorflow.keras.models import load_model as keras_load_model
import numpy as np
import joblib
from datetime import datetime, timedelta

load_dotenv()
prediction_model = Blueprint("prediction_model", __name__)

# Paths
HERE = os.path.dirname(__file__)
MODEL_PATH  = os.path.join(HERE, "model", "global_hybrid_model.keras")
SCALER_PATH = os.path.join(HERE, "model", "global_scaler.pkl")

# FMP config
FMP_API_KEY = os.getenv("FMP_API_KEY")
FMP_API_URL = "https://financialmodelingprep.com/api/v3"

# Globals
_model  = None
_scaler = None

def load_prediction_model():
    global _model, _scaler
    try:
        # load the Keras model
        _model   = keras_load_model(MODEL_PATH)
        # load your MinMaxScaler
        _scaler  = joblib.load(SCALER_PATH)
        print("Model and scaler loaded successfully")
        return True
    except Exception as e:
        import traceback; traceback.print_exc()
        print(f"Error loading model or scaler: {e}")
        return False

@prediction_model.route("/api/prediction/<symbol>", methods=["GET"])
def get_prediction(symbol):
    global _model, _scaler

    # Lazy-load
    if _model is None or _scaler is None:
        if not load_prediction_model():
            return jsonify({"error": "Model load failed"}), 500

    # Build our date window
    end_dt   = datetime.now()
    start_dt = end_dt - timedelta(days=100)
    from_str = start_dt.strftime("%Y-%m-%d")
    to_str   = end_dt.strftime("%Y-%m-%d")

    # Fetch historical from FMP
    url = (
        f"{FMP_API_URL}/historical-price-full/{symbol}"
        f"?from={from_str}&to={to_str}&apikey={FMP_API_KEY}"
    )
    try:
        resp = requests.get(url, timeout=10)
        resp.raise_for_status()
        data = resp.json().get("historical", [])
        if not data:
            return jsonify({"error": "No historical data"}), 404
    except Exception as e:
        return jsonify({"error": f"Data fetch failed: {e}"}), 500

    # Prepare the last 60 days of [close, volume]
    data.sort(key=lambda x: x["date"])
    arr = np.array([[d["close"], d["volume"]] for d in data], dtype=float)
    seq_len = 60
    if len(arr) < seq_len:
        return jsonify({"error": f"Need {seq_len} days, got {len(arr)}"}), 400

    # 🌟 SLICE OUT the last 60 rows, not just one row
    seq    = arr[-seq_len:]              # shape (60,2)
    scaled = _scaler.transform(seq)      # scale each of those 60 rows

    # Predict
    X_pred = scaled[np.newaxis, ...]     # shape (1,60,2)
    y_pred = float(_model.predict(X_pred).flatten()[0])

    # Inverse-scale only the price channel
    dummy       = np.zeros((1, arr.shape[1]))
    dummy[0,0]  = y_pred
    inv         = _scaler.inverse_transform(dummy)
    pred_price  = float(inv[0,0])

    current_price = float(arr[-1,0])
    delta         = pred_price - current_price
    pct           = (delta / current_price) * 100
    next_day      = (end_dt + timedelta(days=1)).strftime("%Y-%m-%d")

    return jsonify({
        "symbol":            symbol,
        "current_price":     current_price,
        "predicted_price":   pred_price,
        "price_change":      delta,
        "price_change_pct":  pct,
        "prediction_date":   next_day
    }), 200
