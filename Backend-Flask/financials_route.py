from flask import Blueprint, jsonify, request
import requests
from datetime import datetime, timedelta
import os
from dotenv import load_dotenv
from concurrent.futures import ThreadPoolExecutor, as_completed

# Load environment variables
load_dotenv()

# Create blueprint
financial_routes = Blueprint('financial_routes', __name__)

# Fetch API key from .env
FMP_API_KEY = os.getenv("FMP_API_KEY")

# Cache for financial data
financial_data_cache = {}
cache_timestamp = datetime.now()
FINANCIAL_CACHE_DURATION = timedelta(hours=12)


@financial_routes.route('/api/financials/<symbol>', methods=['GET'])
def get_financial_data(symbol):
    try:
        cache_key = f"financials_{symbol}"

        # Return cached data if available and valid
        if cache_key in financial_data_cache and datetime.now() - cache_timestamp < FINANCIAL_CACHE_DURATION:
            print(f"Fetching cached data for {symbol}")
            return jsonify(financial_data_cache[cache_key])

        # Define URLs    
        urls = {
            'income_statement': f'https://financialmodelingprep.com/api/v3/income-statement/{symbol}?period=quarter&limit=4&apikey={FMP_API_KEY}',
            'balance_sheet': f'https://financialmodelingprep.com/api/v3/balance-sheet-statement/{symbol}?period=quarter&limit=4&apikey={FMP_API_KEY}',
            'cash_flow': f'https://financialmodelingprep.com/api/v3/cash-flow-statement/{symbol}?period=quarter&limit=4&apikey={FMP_API_KEY}',
            'key_metrics': f'https://financialmodelingprep.com/api/v3/key-metrics-ttm/{symbol}?apikey={FMP_API_KEY}',
            'profile': f'https://financialmodelingprep.com/api/v3/profile/{symbol}?apikey={FMP_API_KEY}'
        }

        # Function to fetch one API
        def fetch_data(name, url):
            response = requests.get(url, timeout=10)
            response.raise_for_status()
            return name, response.json()

        # Run all requests in parallel
        results = {}
        with ThreadPoolExecutor(max_workers=5) as executor:
            futures = [executor.submit(fetch_data, name, url) for name, url in urls.items()]
            for future in as_completed(futures):
                name, data = future.result()
                results[name] = data

        # Build response
        financial_data = {
            'income_statement': results.get('income_statement', []),
            'balance_sheet': results.get('balance_sheet', []),
            'cash_flow': results.get('cash_flow', []),
            'key_metrics': results.get('key_metrics', [{}])[0] if results.get('key_metrics') else {},
            'profile': results.get('profile', [{}])[0] if results.get('profile') else {}
        }

        # Calculate P/E ratio if missing
        metrics = financial_data['key_metrics']
        if metrics and 'peRatio' not in metrics:
            if 'price' in metrics and 'netIncomePerShare' in metrics and metrics['netIncomePerShare'] != 0:
                metrics['peRatio'] = metrics['price'] / metrics['netIncomePerShare']

        # Cache the response
        financial_data_cache[cache_key] = financial_data
        cache_timestamp
        cache_timestamp = datetime.now()

        return jsonify(financial_data)

    except Exception as e:
        import traceback
        print(f"Error fetching financial data for {symbol}: {e}")
        print(traceback.format_exc())

        # Fallback to cache if available
        if cache_key in financial_data_cache:
            return jsonify(financial_data_cache[cache_key])

        return jsonify({"error": str(e)}), 500
