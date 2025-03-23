from flask import Blueprint, jsonify, request
import requests
from functools import lru_cache
from datetime import datetime, timedelta
import time
import random
import os
from dotenv import load_dotenv

load_dotenv()

stock_routes = Blueprint('stock_routes', __name__)

FMP_API_KEY = os.getenv("FMP_API_KEY")

# Logo cache with timestamp
logo_cache = {}
cache_timestamp = datetime.now()
CACHE_DURATION = timedelta(hours=24)  # Cache logos for 24 hours

# Stock data cache
stock_data_cache = {}
historical_data_cache = {}
stock_cache_timestamp = datetime.now()
STOCK_CACHE_DURATION = timedelta(minutes=5)  # Cache stock data for 1 minute

def get_logo_from_cache_or_api(symbol):
    global cache_timestamp
    
    # Clear cache if it's older than CACHE_DURATION
    if datetime.now() - cache_timestamp > CACHE_DURATION:
        logo_cache.clear()
        cache_timestamp = datetime.now()
        print("Cache cleared due to age")
    
    # Return from cache if available
    if symbol in logo_cache:
        print(f"Logo for {symbol} found in cache")
        return logo_cache[symbol]
    
    try:
        # Fetch from FMP API
        response = requests.get(
            f'https://financialmodelingprep.com/api/v3/profile/{symbol}?apikey={FMP_API_KEY}',
            timeout=5
        )
        
        if response.status_code == 200:
            data = response.json()
            if data and len(data) > 0 and 'image' in data[0]:
                logo_url = data[0]['image']
                logo_cache[symbol] = logo_url
                print(f"Logo for {symbol} cached successfully")
                return logo_url
    
    except Exception as e:
        print(f"Error fetching logo for {symbol}: {str(e)}")

def fetch_with_retry(ticker_symbol, max_retries=2):
    """Fetch stock data with FMP API"""
    for attempt in range(max_retries):
        try:
            # Use FMP API to get quote data
            response = requests.get(
                f'https://financialmodelingprep.com/api/v3/quote/{ticker_symbol}?apikey={FMP_API_KEY}',
                timeout=5
            )
            
            if response.status_code != 200:
                raise Exception(f"API returned status code {response.status_code}")
                
            data = response.json()
            if not data or len(data) < 1:
                raise ValueError("Incomplete data received")
                
            return data[0]  # FMP returns an array, even for single quotes
        except Exception as e:
            if attempt < max_retries - 1:
                delay = (2 ** attempt) + random.uniform(0.1, 0.5)
                print(f"Error for {ticker_symbol}, retrying in {delay:.2f}s: {str(e)}")
                time.sleep(delay)
                continue
            raise

@stock_routes.route('/api/stocks/watchlist', methods=['GET'])
def get_watchlist_data():
    global stock_data_cache, stock_cache_timestamp
    
    # Check if cached data is still valid
    if datetime.now() - stock_cache_timestamp < STOCK_CACHE_DURATION and stock_data_cache:
        print("Returning cached stock data")
        return jsonify(stock_data_cache)
        
    try:
        symbols = ['AAPL', 'MSFT', 'GOOGL', 'TSLA', 'PLTR', 'AMD', 'UPS', 'AMZN', 'NFLX']
        symbols_string = ','.join(symbols)
        stock_data = []
        
        # Use batch quotes to get all symbols in one call
        response = requests.get(
            f'https://financialmodelingprep.com/api/v3/quote/{symbols_string}?apikey={FMP_API_KEY}',
            timeout=10
        )
        
        if response.status_code != 200:
            raise Exception(f"API returned status code {response.status_code}")
            
        quote_data = response.json()
        
        for quote in quote_data:
            symbol = quote.get('symbol')
            # Get logo with caching
            logo_url = get_logo_from_cache_or_api(symbol)
            
            stock_data.append({
                'symbol': symbol,
                'name': quote.get('name', symbol),
                'price': quote.get('price', 0),
                'change': quote.get('change', 0),
                'changePercent': quote.get('changesPercentage', 0),
                'currency': 'USD',  # FMP typically returns USD prices
                'logo': logo_url
            })

        if not stock_data:
            raise Exception("No stock data was fetched")

        # Update cache
        stock_data_cache = stock_data
        stock_cache_timestamp = datetime.now()
        print(f"Updated stock cache with {len(stock_data)} symbols")
        
        return jsonify(stock_data)
    except Exception as e:
        print(f"Error in watchlist: {str(e)}")
        # If we have cached data but it's expired, use it anyway in emergency
        if stock_data_cache:
            print("Using expired cache as fallback")
            return jsonify(stock_data_cache)
            
        # Return empty list if everything fails
        return jsonify([]), 500

@stock_routes.route("/api/stocks/historical/<symbol>", methods=['GET'])
def get_historical_data(symbol):
    timeframe = request.args.get('timeframe', '1D')
    
    try:
        cache_key = f"{symbol}_{timeframe}"
        
        # Check if we have cached data
        if cache_key in historical_data_cache and datetime.now() - stock_cache_timestamp < STOCK_CACHE_DURATION:
            print(f"Returning cached historical data for {cache_key}")
            return jsonify(historical_data_cache[cache_key])
        
        # Map timeframes to FMP parameters
        timeframe_mapping = {
            '1D': '5min',
            '1W': '30min',
            '1M': '1hour',
            '3M': '4hour',
            '1Y': '1day',
            'ALL': '1day'
        }
        
        interval = timeframe_mapping.get(timeframe, '30min')
        
        # For "ALL" timeframe, use the full historical endpoint
        if timeframe == 'ALL':
            url = f'https://financialmodelingprep.com/api/v3/historical-price-full/{symbol}?apikey={FMP_API_KEY}'
        else:
            url = f'https://financialmodelingprep.com/api/v3/historical-chart/{interval}/{symbol}?apikey={FMP_API_KEY}'
        
        print(f"Fetching historical data from URL: {url}")
        response = requests.get(url, timeout=10)
        
        if response.status_code != 200:
            raise Exception(f"API returned status code {response.status_code}")
        
        json_data = response.json()
        
        # Debug print to see the structure
        print(f"FMP data structure for {symbol}: {type(json_data)}")
        if json_data and isinstance(json_data, list) and len(json_data) > 0:
            print(f"First record: {json_data[0]}")
        
        # Handle different response formats for different endpoints
        historical_data = []
        
        if timeframe == 'ALL' and isinstance(json_data, dict):
            # Full historical endpoint returns a different format
            historical_list = json_data.get('historical', [])
            historical_list.reverse()  # Reverse to get chronological order
            
            for record in historical_list:
                historical_data.append({
                    'date': record.get('date', ''),
                    'open': float(round(record.get('open', 0), 2)),
                    'close': float(round(record.get('close', 0), 2)),
                    'low': float(round(record.get('low', 0), 2)),
                    'high': float(round(record.get('high', 0), 2)),
                    'volume': float(record.get('volume', 0))
                })
        elif isinstance(json_data, list):
            # Standard historical chart endpoint
            for record in json_data:
                historical_data.append({
                    'date': record.get('date', ''),
                    'open': float(round(record.get('open', 0), 2)),
                    'close': float(round(record.get('close', 0), 2)),
                    'low': float(round(record.get('low', 0), 2)),
                    'high': float(round(record.get('high', 0), 2)),
                    'volume': float(record.get('volume', 0))
                })
        
        # Sort data by date
        sorted_data = sorted(historical_data, key=lambda x: parse_date(x['date']))
        
        # Filter data based on timeframe
        filtered_data = timeframe_data_filter(sorted_data, timeframe)
        
        # Cache the results
        historical_data_cache[cache_key] = filtered_data
        
        # Debug the output
        print(f"Returning {len(filtered_data)} historical data points for {symbol}")
        
        return jsonify(filtered_data)
            
    except Exception as e:
        import traceback
        print(f"Error fetching historical data: {str(e)}")
        print(traceback.format_exc())  # Print the full traceback
        
        # Return empty data with error status
        return jsonify([]), 500
    

# filtering data to represent on the chart

def timeframe_data_filter(data, timeframe):
    now = datetime.now()

    # Check for the weekend to avoid chart not displaying
    weekend = now.weekday() >= 5

    if timeframe == '1D':
        if weekend:
            # when its weekend, include Friday data 
            # for saturday goes back 1 day
            # for sunday go back 2 days
            extra_days = now.weekday() - 4 
            start_date = now - timedelta(days=1 + extra_days)
        else:
            start_date = now - timedelta(days=1)
    elif timeframe == '1W':
        start_date = now - timedelta(weeks=1)
    elif timeframe == '1M':
        start_date = now - timedelta(days=30)
    elif timeframe == '3M':
        start_date = now - timedelta(days=90)
    elif timeframe == '1Y':
        start_date = now - timedelta(days=365)
    elif timeframe == 'ALL':
        return data
    else:
        return data

    return [item for item in data if datetime.strptime(item['date'], '%Y-%m-%d %H:%M:%S') >= start_date]



def parse_date(date_str):
    for fmt in ('%Y-%m-%d %H:%M:%S', '%Y-%m-%d'):  # Try both formats
        try:
            return datetime.strptime(date_str, fmt)
        except ValueError:
            continue
    raise ValueError(f"Date format not recognized: {date_str}")
