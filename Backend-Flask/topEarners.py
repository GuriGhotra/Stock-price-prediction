from flask import Blueprint, jsonify, request
import requests
from datetime import datetime, timedelta
import os
from dotenv import load_dotenv

load_dotenv()

top_earners_routes = Blueprint('top_earners_routes', __name__)

# Fetching API key
API_KEY = os.getenv('FMP_API_KEY')

# Data cache
top_earners_cache = {}
top_earners_cache_timestamp = datetime.now()
CACHE_DURATION = timedelta(minutes=15)

# Default currency
DEFAULT_CURRENCY = 'USD'

@top_earners_routes.route('/api/stocks/top-earners', methods=['GET'])
def get_top_earners():
    global top_earners_cache, top_earners_cache_timestamp

    # Check if cache exists and is valid
    if top_earners_cache and datetime.now() - top_earners_cache_timestamp < CACHE_DURATION:
        print("Returning cached top earners data")
        return jsonify(top_earners_cache)

    try:
        # Get gainers (top earners) stocks
        gainers_url = f'https://financialmodelingprep.com/api/v3/stock/gainers?apikey={API_KEY}'
        response = requests.get(gainers_url, timeout=10)
        
        if response.status_code != 200:
            raise Exception(f"API returned status code {response.status_code}")
        
        gainers_raw = response.json()
        
        
        stock_list = gainers_raw.get('mostGainerStock', [])[:8]  # Get first 8 stocks
        
        top_earners = []

        for stock in stock_list:
            if not isinstance(stock, dict):  # Skip if not a dictionary
                continue
                
            symbol = stock.get('ticker', stock.get('symbol', ''))
            company_name = stock.get('companyName', stock.get('name', ''))
            
            # Fetch additional info like logo and currency
            logo_url = None
            currency = DEFAULT_CURRENCY
            additional_info_url = f'https://financialmodelingprep.com/api/v3/profile/{symbol}?apikey={API_KEY}'
            
            try:
                info_response = requests.get(additional_info_url, timeout=5)
                if info_response.status_code == 200:
                    info_data = info_response.json()
                    if info_data and isinstance(info_data, list) and len(info_data) > 0:
                        profile = info_data[0]
                        logo_url = profile.get('image')
                        currency = profile.get('currency', DEFAULT_CURRENCY)
            except Exception as e:
                print(f"Error fetching additional info for {symbol}: {str(e)}")

            top_earners.append({
                'symbol': symbol,
                'name': company_name,
                'price': stock.get('price', 0),
                'change': stock.get('changes', stock.get('change', 0)),
                'changePercent': stock.get('changesPercentage', 0),
                'currency': currency,
                'logo': logo_url
            })

        # Update cache
        top_earners_cache = top_earners
        top_earners_cache_timestamp = datetime.now()
        print(f"Updated top earners cache with {len(top_earners)} stocks")
        
        return jsonify(top_earners)

    except Exception as e:
        import traceback
        print(f"Error fetching top earners: {str(e)}")
        print(traceback.format_exc())
        
        # If cached data is stored but it's expired, use it anyway in emergency
        if top_earners_cache:
            print("Using expired cache as fallback")
            return jsonify(top_earners_cache)
            
        # Return empty list if everything fails
        return jsonify([]), 500