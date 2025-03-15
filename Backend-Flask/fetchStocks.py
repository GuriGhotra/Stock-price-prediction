from flask import Blueprint, jsonify, request
import requests
import yfinance as yf
from functools import lru_cache
from datetime import datetime, timedelta
import time
import random
import os
from dotenv import load_dotenv

load_dotenv()

stock_routes = Blueprint('stock_routes', __name__)

# check for production or development
is_production = os.environ.get('ENVIRONMENT', 'production') == 'production'

FMP_API_KEY = 'z1wO8RoM0YO70SweuyXm9YIzidXH0VPa'

# Logo cache with timestamp
logo_cache = {}
cache_timestamp = datetime.now()
CACHE_DURATION = timedelta(hours=24)  # Cache logos for 24 hours

# Stock data cache
stock_data_cache = {}
stock_cache_timestamp = datetime.now()
STOCK_CACHE_DURATION = timedelta(minutes=5)  # Cache stock data for 5 minutes

# Fallback data for when Yahoo Finance is rate limiting
FALLBACK_DATA = {
    'AAPL': {'name': 'Apple Inc.', 'price': 185.72, 'change': 0.58, 'changePercent': 0.31, 'currency': 'USD'},
    'MSFT': {'name': 'Microsoft Corporation', 'price': 418.43, 'change': 1.20, 'changePercent': 0.29, 'currency': 'USD'},
    'GOOGL': {'name': 'Alphabet Inc.', 'price': 145.90, 'change': 0.75, 'changePercent': 0.52, 'currency': 'USD'},
    'TSLA': {'name': 'Tesla, Inc.', 'price': 193.57, 'change': -1.23, 'changePercent': -0.63, 'currency': 'USD'},
    'PLTR': {'name': 'Palantir Technologies Inc.', 'price': 25.42, 'change': 0.32, 'changePercent': 1.27, 'currency': 'USD'},
    'AMD': {'name': 'Advanced Micro Devices, Inc.', 'price': 178.48, 'change': 1.56, 'changePercent': 0.88, 'currency': 'USD'},
    'UPS': {'name': 'United Parcel Service, Inc.', 'price': 151.12, 'change': -0.43, 'changePercent': -0.28, 'currency': 'USD'},
    'AMZN': {'name': 'Amazon.com, Inc.', 'price': 175.35, 'change': 1.05, 'changePercent': 0.60, 'currency': 'USD'},
    'NFLX': {'name': 'Netflix, Inc.', 'price': 627.89, 'change': 5.32, 'changePercent': 0.85, 'currency': 'USD'}
}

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
        print(f"Fetching logo for {symbol} from API")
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
    
    # Fallback logos if API fails
    fallback_logos = {
        'AAPL': "https://upload.wikimedia.org/wikipedia/commons/a/ab/Apple-logo.png",
        'MSFT': "https://upload.wikimedia.org/wikipedia/commons/2/25/Microsoft_icon.svg",
        'GOOGL': "https://upload.wikimedia.org/wikipedia/commons/5/53/Google_%22G%22_Logo.svg",
        'TSLA': "https://upload.wikimedia.org/wikipedia/commons/b/bd/Tesla_Motors.svg",
        'PLTR': "https://upload.wikimedia.org/wikipedia/commons/1/13/Palantir_Technologies_logo.svg",
        'AMD': "https://upload.wikimedia.org/wikipedia/commons/7/7c/AMD_Logo.svg",
        'UPS': "https://upload.wikimedia.org/wikipedia/commons/1/1b/UPS_Logo.svg",
        'AMZN': "https://upload.wikimedia.org/wikipedia/commons/4/4a/Amazon_icon.svg",
        'NFLX': "https://upload.wikimedia.org/wikipedia/commons/0/08/Netflix_2015_logo.svg"
    }
    
    fallback_logo = fallback_logos.get(symbol)
    if fallback_logo:
        logo_cache[symbol] = fallback_logo
        print(f"Using fallback logo for {symbol}")
        return fallback_logo
    
    return None

def fetch_with_retry(ticker_symbol, max_retries=2):
    """Fetch stock data with retry logic"""
    for attempt in range(max_retries):
        try:
            ticker = yf.Ticker(ticker_symbol)
            info = ticker.info
            if not info or len(info) < 5:  # Basic validation
                raise ValueError("Incomplete data received")
            return info
        except Exception as e:
            if "429" in str(e) and attempt < max_retries - 1:
                # Add jitter to avoid thundering herd
                delay = (2 ** attempt) + random.uniform(0.1, 0.5)
                print(f"Rate limited for {ticker_symbol}, retrying in {delay:.2f}s")
                time.sleep(delay)
                continue
            # Use fallback on last attempt
            raise

@stock_routes.route('/api/stocks/watchlist', methods=['GET'])
def get_watchlist_data():
    global stock_data_cache, stock_cache_timestamp
    
    # If we're in production, only use fallback data
    if is_production:
        # Construct response from fallback data
        symbols = ['AAPL', 'MSFT', 'GOOGL', 'TSLA', 'PLTR', 'AMD', 'UPS', 'AMZN', 'NFLX']
        fallback_results = []
        for symbol in symbols:
            if symbol in FALLBACK_DATA:
                data = FALLBACK_DATA[symbol]
                logo_url = get_logo_from_cache_or_api(symbol)
                fallback_results.append({
                    'symbol': symbol,
                    'name': data['name'],
                    'price': data['price'],
                    'change': data['change'], 
                    'changePercent': data['changePercent'],
                    'currency': data['currency'],
                    'logo': logo_url
                })
        return jsonify(fallback_results)
    
    # Development code below - only runs when not in production
    # Check if cached data is still valid
    if datetime.now() - stock_cache_timestamp < STOCK_CACHE_DURATION and stock_data_cache:
        print("Returning cached stock data")
        return jsonify(stock_data_cache)
        
    try:
        symbols = ['AAPL', 'MSFT', 'GOOGL', 'TSLA', 'PLTR', 'AMD', 'UPS', 'AMZN', 'NFLX']
        stock_data = []
        
        # Add 0.2s delay between requests to avoid rate limiting
        for symbol in symbols:
            try:
                # Try to get data with retry logic
                info = fetch_with_retry(symbol)
                
                # Get logo with caching
                logo_url = get_logo_from_cache_or_api(symbol)
                
                stock_data.append({
                    'symbol': symbol,
                    'name': info.get('shortName', symbol),
                    'price': info.get('currentPrice', 0),
                    'change': info.get('regularMarketChange', 0),
                    'changePercent': info.get('regularMarketChangePercent', 0),
                    'currency': info.get('currency', 'USD'),
                    'logo': logo_url
                })
                
                # Add small delay between requests
                time.sleep(0.2)
                
            except Exception as e:
                print(f"Error fetching data for {symbol}: {str(e)}")
                # Use fallback data
                if symbol in FALLBACK_DATA:
                    fallback = FALLBACK_DATA[symbol]
                    logo_url = get_logo_from_cache_or_api(symbol)
                    stock_data.append({
                        'symbol': symbol,
                        'name': fallback['name'],
                        'price': fallback['price'],
                        'change': fallback['change'],
                        'changePercent': fallback['changePercent'],
                        'currency': fallback['currency'],
                        'logo': logo_url
                    })
                    print(f"Using fallback data for {symbol}")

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
            
        # Last resort fallback - construct from static data

        #### might be redunant code so need to review before publishing
        fallback_results = []
        for symbol in symbols:
            if symbol in FALLBACK_DATA:
                data = FALLBACK_DATA[symbol]
                fallback_results.append({
                    'symbol': symbol,
                    'name': data['name'],
                    'price': data['price'],
                    'change': data['change'], 
                    'changePercent': data['changePercent'],
                    'currency': data['currency'],
                    'logo': get_logo_from_cache_or_api(symbol)
                })
                
        return jsonify(fallback_results)
    
@stock_routes.route("/api/stocks/historical/<symbol>", methods=['GET'])
def get_historical_data(symbol):
    timeframe = request.args.get('timeframe', '1D')
    
    # If we're in production, use only fallback data
    if is_production:
        fallback_historical = generate_fallback_historical_data(symbol, timeframe)
        return jsonify(fallback_historical)
    
    # Development code below
    try:
        cache_key = f"{symbol}_{timeframe}"
        
        # Check if we have cached data
        if cache_key in stock_data_cache and datetime.now() - stock_cache_timestamp < STOCK_CACHE_DURATION:
            print(f"Returning cached historical data for {cache_key}")
            return jsonify(stock_data_cache[cache_key])
        
        # Map timeframes to yfinance parameters
        timeframe_mapping = {
            '1D': ('1d', '5m'),
            '1W': ('1wk', '15m'),
            '1M': ('1mo', '1d'),
            '3M': ('3mo', '1d'),
            '1Y': ('1y', '1wk'),
            'ALL': ('max', '1mo')
        }
        
        period, interval = timeframe_mapping.get(timeframe, ('1d', '30m'))
        
        for attempt in range(2):
            try:
                ticker = yf.Ticker(symbol)
                df = ticker.history(period=period, interval=interval)
                
                # If we got empty data, try once more
                if df.empty and attempt < 1:
                    print(f"Empty data for {symbol}, retrying...")
                    time.sleep(1)
                    continue
                    
                # Convert DataFrame to records and handle the MultiIndex
                df_records = df.reset_index().to_dict('records')
                
                # Formatting data
                historical_data = []
                for record in df_records:
                    historical_data.append({
                        'date': record['Datetime'].strftime('%Y-%m-%d %H:%M:%S') if 'Datetime' in record else record['Date'].strftime('%Y-%m-%d'),
                        'open': float(round(record['Open'], 2)),
                        'close': float(round(record['Close'], 2)),
                        'low': float(round(record['Low'], 2)),
                        'high': float(round(record['High'], 2)),
                        'volume': float(record['Volume'])
                    })
                
                # Cache the results
                stock_data_cache[cache_key] = historical_data
                
                return jsonify(historical_data)
                
            except Exception as e:
                if attempt < 1:
                    print(f"Error in historical data, retrying: {str(e)}")
                    time.sleep(1)
                else:
                    raise
        
        raise Exception("Failed to fetch historical data after retries")
        
    except Exception as e:
        print(f"Error fetching historical data: {str(e)}")
        
        # Generate fallback data if needed (e.g., for demo/testing)
        if symbol in FALLBACK_DATA:
            fallback_historical = generate_fallback_historical_data(symbol, timeframe)
            return jsonify(fallback_historical)
            
        return jsonify({'error': str(e)}), 400

def generate_fallback_historical_data(symbol, timeframe):
    """Generate synthetic fallback data when API fails"""
    base_price = FALLBACK_DATA.get(symbol, {}).get('price', 100)
    points = 50  # Number of data points to generate
    
    if timeframe == '1D':
        start_date = datetime.now().replace(hour=9, minute=30, second=0)
        interval = timedelta(minutes=5)
    elif timeframe == '1W':
        start_date = datetime.now() - timedelta(days=7)
        interval = timedelta(hours=3)
    elif timeframe == '1M':
        start_date = datetime.now() - timedelta(days=30)
        interval = timedelta(days=1)
    elif timeframe == '3M':
        start_date = datetime.now() - timedelta(days=90)
        interval = timedelta(days=3)
    elif timeframe == '1Y':
        start_date = datetime.now() - timedelta(days=365)
        interval = timedelta(days=14)
    else:  # 'ALL'
        start_date = datetime.now() - timedelta(days=1825)  # ~5 years
        interval = timedelta(days=60)
    
    data = []
    current_price = base_price
    
    for i in range(points):
        date = start_date + (interval * i)
        # Random walk with volatility based on stock
        volatility = base_price * 0.02  # 2% volatility
        change = random.normalvariate(0, volatility)
        
        # Ensure we don't go negative
        current_price = max(current_price + change, 1.0)
        
        # Generate OHLC data with some randomness
        high = current_price * (1 + random.uniform(0, 0.015))
        low = current_price * (1 - random.uniform(0, 0.015))
        open_price = low + random.uniform(0, high-low)
        close_price = low + random.uniform(0, high-low)
        
        data.append({
            'date': date.strftime('%Y-%m-%d %H:%M:%S'),
            'open': round(open_price, 2),
            'high': round(high, 2),
            'low': round(low, 2),
            'close': round(close_price, 2),
            'volume': int(random.uniform(500000, 5000000))
        })
    
    return data