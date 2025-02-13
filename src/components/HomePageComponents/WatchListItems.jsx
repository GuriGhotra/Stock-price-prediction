import React, { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';

const WatchlistItem = ({ symbol, name, price, change, changePercent, logo }) => {
  const isPositive = change >= 0;

  return (
    <div className="flex items-center justify-between p-4 hover:bg-gray-800 hover:text-white rounded-lg transition duration-300 ease-in-out cursor-pointer">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full overflow-hidden  flex items-center justify-center">
          {(logo || fallbackLogoMap[symbol]) ? (
            <img 
              src={logo || fallbackLogoMap[symbol]}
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

const WatchlistContainer = ({onSelectStock}) => {
  const [stocksData, setStocksData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchStockData = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch(`${import.meta.env.VITE_API_URL}/api/stocks/watchlist`)
        if (!response.ok) {
          throw new Error('Failed to fetch stock data');
        }

        const data = await response.json();
        setStocksData(data);

        // Automatically select the first stock when data is loaded
        if (data.length > 0 && onSelectStock) {
          onSelectStock(data[0]);
        }

      } catch (error) {
        console.error('Error fetching stock data:', error);
        setError(error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchStockData();
    // Refresh every minute
    const interval = setInterval(fetchStockData, 60000);

    return () => clearInterval(interval);
  }, []);

  // Make WatchlistItem clickable
  const handleStockClick = (stock) => {
    if (onSelectStock) {
      onSelectStock(stock);
    }
  };

  if (loading) {
    return (
      <div className="
       w-80 h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 text-blue-500 animate-spin mx-auto" />
          <p className=" mt-2">Loading watchlist...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-80 h-screen flex items-center justify-center">
        <div className="text-center p-4">
          <div className="text-red-500 mb-2">⚠️</div>
          <p className="text-red-500 mb-4">{error}</p>
          <button 
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className=" max-w-[700px] my-4  border">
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
            />
          </div>
        ))}
      </div>
    </div>
  );
};

export default WatchlistContainer;