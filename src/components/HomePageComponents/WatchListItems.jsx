import React, { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';

const WatchlistItem = ({ symbol, name, price, change, changePercent, logo, isSelected }) => {
  const isPositive = change >= 0;

  return (
    <div className={`flex items-center justify-between p-4 hover:bg-gray-800 hover:text-white rounded-lg transition duration-300 ease-in-out cursor-pointer ${isSelected ? 'bg-gray-800 text-white' : ''}`}>
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full overflow-hidden flex items-center justify-center bg-gray-800">
          {logo ? (
            <img 
              src={logo}
              alt={symbol}
              className="w-full h-full object-contain p-1"
              onError={(e) => {
                e.target.outerHTML = `
                  <div class="w-full h-full flex items-center justify-center font-bold">
                    ${symbol[0]}
                  </div>
                `;
              }}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center font-bold">
              {symbol[0]}
            </div>
          )}
        </div>
        <div>
          <h3 className="font-semibold">{name}</h3>
          <span className="text-gray-400 text-sm">{symbol}</span>
        </div>
      </div>
      <div className="text-right">
        <div>${price?.toFixed(2) || '0.00'}</div>
        <div className={`text-sm ${isPositive ? 'text-[#06D6A0]' : 'text-red-500'}`}>
          {change?.toFixed(2) || '0.00'} ({changePercent?.toFixed(2) || '0.00'}%)
        </div>
      </div>
    </div>
  );
};



const WatchlistContainer = ({ onSelectStock }) => {
  const [stocksData, setStocksData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);
  
  // Track currently selected stock
  const [selectedSymbol, setSelectedSymbol] = useState(() => {
    return localStorage.getItem('selectedStock') || '';
  });

  // Function to get the correct API URL
  const getApiBaseUrl = () => {
    return import.meta.env.VITE_API_URL || 'http://127.0.0.1:5000';
  };

  useEffect(() => {
    const fetchStockData = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Use the environment variable for the API URL
        const apiBaseUrl = getApiBaseUrl();

        const response = await fetch(`${apiBaseUrl}/api/stocks/watchlist`, {
          credentials: 'include'
        });
        
        if (!response.ok) {
          throw new Error(`Failed to fetch stock data: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();
        console.log("Fetched watchlist data:", data.length, "stocks"); // Debug log
        setStocksData(data);

        // Handle stock selection with localStorage
        if (data.length > 0 && onSelectStock) {
          const savedSymbol = localStorage.getItem('selectedStock');
          
          if (savedSymbol) {
            // Find the stock with the saved symbol
            const savedStock = data.find(stock => stock.symbol === savedSymbol);
            if (savedStock) {
              // If the saved stock exists in the new data, select it
              onSelectStock(savedStock);
              setSelectedSymbol(savedSymbol);
            } else {
              // If the saved stock no longer exists, select the first one
              onSelectStock(data[0]);
              setSelectedSymbol(data[0].symbol);
              localStorage.setItem('selectedStock', data[0].symbol);
            }
          } else {
            // No saved selection, select the first stock
            onSelectStock(data[0]);
            setSelectedSymbol(data[0].symbol);
            localStorage.setItem('selectedStock', data[0].symbol);
          }
        }

      } catch (error) {
        console.error('Error fetching stock data:', error);
        setError(error.message);
        
        // Implement retry logic for errors
        if (retryCount < 3) {
          const delay = Math.pow(2, retryCount) * 1000; // Exponential backoff
          console.log(`Retry attempt ${retryCount + 1} in ${delay/1000} seconds...`);
          setTimeout(() => {
            setRetryCount(prev => prev + 1);
          }, delay);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchStockData();
    
    // Refresh every minute
    const interval = setInterval(fetchStockData, 60000);

    return () => clearInterval(interval);
  }, [onSelectStock, retryCount]);

  // Make WatchlistItem clickable
  const handleStockClick = (stock) => {
    if (onSelectStock) {
      onSelectStock(stock);
      setSelectedSymbol(stock.symbol);
      localStorage.setItem('selectedStock', stock.symbol);
    }
  };

  // Loader & animation for the containers

  if (loading && stocksData.length === 0) {
    return (
      <div className="w-80 h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 text-blue-500 animate-spin mx-auto" />
          <p className="mt-2">Loading watchlist...</p>
          {retryCount > 0 && <p className="text-xs text-gray-500">Retry attempt {retryCount}/3</p>}
        </div>
      </div>
    );
  }

  if (error && stocksData.length === 0) {
    return (
      <div className="w-80 h-screen flex items-center justify-center">
        <div className="text-center p-4">
          <div className="text-red-500 mb-2">⚠️</div>
          <p className="text-red-500 mb-4">{error}</p>
          <button 
            onClick={() => {
              setRetryCount(0); // Reset retry count to trigger a fresh attempt
            }}
            className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  //  returning the logic 
  return (
    <div className="max-w-[700px] my-4 border rounded-md">
      <div className="p-4 border-b shadow-md bg-gray-900">
        <h2 className="text-xl font-bold text-center text-white">Watchlist</h2>
      </div>
      <div className="overflow-y-auto">
        {stocksData.map((stock) => (
          <div
           className='p-4 shadow-md'
           key={stock.symbol}
           onClick={() => handleStockClick(stock)}>
            <WatchlistItem 
              key={stock.symbol}
              {...stock}
              isSelected={stock.symbol === selectedSymbol}
            />
          </div>
        ))}
      </div>
    </div>
  );
};

export default WatchlistContainer;