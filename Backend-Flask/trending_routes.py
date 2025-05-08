from flask import Blueprint, jsonify, request
import requests
from datetime import datetime, timedelta
import time
import random
import os
from dotenv import load_dotenv

load_dotenv()

trending_routes = Blueprint('trending_routes', __name__)

# Fecthing API key
API_KEY = os.getenv('FMP_API_KEY')


# Data cache
trending_data_cache = {}
cache_timestamp = datetime.now()
CACHE_DURATION = timedelta(minutes=15)



# Exchange to currency mapping
EXCHANGE_CURRENCY_MAP = {
    'LSE': 'GBP',      # London Stock Exchange
    'FTSE': 'GBP',     # FTSE
    'LON': 'GBP',      # London
}

# Default is USD for NYSE, NASDAQ, etc.
DEFAULT_CURRENCY = 'USD'


# Routes

@trending_routes.route('/api/stocks/trending', methods=['GET'])
def get_trending_stocks():
    # Getting trending stocks based on activity
    global trending_data_cache, cache_timestamp  # Add this line

    # if check for cache exists already
    if trending_data_cache and datetime.now() - cache_timestamp < CACHE_DURATION:
        print("Returning cached trending data")
        return jsonify(trending_data_cache)

    try:
        # Get most active stocks
        most_active_url = f'https://financialmodelingprep.com/api/v3/stock/actives?apikey={API_KEY}'
        response = requests.get(most_active_url, timeout=10)
        
        if response.status_code != 200:
            raise Exception(f"API returned status code {response.status_code}")
        
        trending_raw = response.json()
        
        # The actual stock list is in the 'mostActiveStock' key
        stock_list = trending_raw.get('mostActiveStock', [])[:8]  # Get first 8 stocks
        
        trending_stocks = []

        for stock in stock_list:
            if not isinstance(stock, dict):  # Skip if not a dictionary
                continue
                
            symbol = stock.get('ticker', stock.get('symbol', ''))  # Some APIs use 'ticker' instead of 'symbol'
            company_name = stock.get('companyName', stock.get('name', ''))
            
            # Fetch additional info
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

            trending_stocks.append({
                'symbol': symbol,
                'name': company_name,
                'price': stock.get('price', 0),
                'change': stock.get('changes', stock.get('change', 0)),  # Some APIs use 'changes' instead of 'change'
                'changePercent': stock.get('changesPercentage', 0),
                'currency': currency,
                'logo': logo_url
            })

        # Update cache
        trending_data_cache = trending_stocks
        cache_timestamp = datetime.now()
        print(f"Updated trending stocks cache with {len(trending_stocks)} stocks")
        
        return jsonify(trending_stocks)

    except Exception as e:
        import traceback
        print(f"Error fetching trending stocks: {str(e)}")
        print(traceback.format_exc())
        
        # If cached data is stored but it's expired, use it anyway in emergency
        if trending_data_cache:
            print("Using expired cache as fallback")
            return jsonify(trending_data_cache)
            
        # Return empty list if everything fails
        return jsonify([]), 500