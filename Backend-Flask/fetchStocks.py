from flask import Blueprint, jsonify, request
import requests
import yfinance as yf
from functools import lru_cache
from datetime import datetime, timedelta

stock_routes = Blueprint('stock_routes', __name__)

FMP_API_KEY = 'z1wO8RoM0YO70SweuyXm9YIzidXH0VPa'

# Logo cache with timestamp
logo_cache = {}
cache_timestamp = datetime.now()
CACHE_DURATION = timedelta(hours=24)  # Cache logos for 24 hours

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
            f'https://financialmodelingprep.com/api/v3/profile/{symbol}?apikey={FMP_API_KEY}'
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
        'PLTR': "https://upload.wikimedia.org/wikipedia/commons/1/13/Palantir_Technologies_logo.svg"
    }
    
    fallback_logo = fallback_logos.get(symbol)
    if fallback_logo:
        logo_cache[symbol] = fallback_logo
        print(f"Using fallback logo for {symbol}")
        return fallback_logo
    
    return None

@stock_routes.route('/api/stocks/watchlist', methods=['GET'])
def get_watchlist_data():
    try:
        symbols = ['AAPL', 'MSFT', 'GOOGL', 'TSLA', 'PLTR', 'AMD', 'UPS', 'AMZN', 'NFLX']
        stock_data = []

        for symbol in symbols:
            try:
                ticker = yf.Ticker(symbol)
                info = ticker.info
                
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
                
            except Exception as e:
                print(f"Error fetching data for {symbol}: {str(e)}")
                continue

        if not stock_data:
            raise Exception("No stock data was fetched")

        return jsonify(stock_data)
    except Exception as e:
        print(f"Error in watchlist: {str(e)}")
        return jsonify({'error': str(e)}), 400
    
@stock_routes.route("/api/stocks/historical/<symbol>", methods=['GET'])
def get_historical_data(symbol):
    try:
        timeframe = request.args.get('timeframe', '1D')
        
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
        
        ticker = yf.Ticker(symbol)
        df = ticker.history(period=period, interval=interval)
        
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

        return jsonify(historical_data)
    except Exception as e:
        print(f"Error fetching historical data: {str(e)}")
        return jsonify({'error': str(e)}), 400
    
