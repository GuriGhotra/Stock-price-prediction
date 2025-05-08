// src/HomePageComponents/Trending.jsx
import React, { useState, useEffect, useRef } from 'react';
import { Loader2 } from 'lucide-react';

// A simple StockItem display component
const StockItem = ({ symbol, name, price, change, changePercent, logo, isSelected }) => {
  const isPositive = change >= 0;

  return (
    <div
      className={`
        flex items-center justify-between p-4 rounded-lg transition-all
        hover:bg-gray-800 hover:text-white ease-in-out duration-300 cursor-pointer
        ${isSelected ? 'bg-gray-800 text-white' : ''}
      `}
    >
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full overflow-hidden flex items-center justify-center bg-gray-800">
          {logo ? (
            <img
              src={logo}
              alt={symbol}
              className="w-full h-full object-contain p-1"
              onError={e => {
                e.target.outerHTML = `
                  <div class="w-full h-full flex items-center justify-center font-bold bg-gray-300 rounded-full">
                    ${symbol[0]}
                  </div>
                `;
              }}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center font-bold bg-gray-300 rounded-full">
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
        <div>${typeof price === 'number' ? price.toFixed(2) : '0.00'}</div>
        <div className={`text-sm ${isPositive ? 'text-green-500' : 'text-red-500'}`}>
          {typeof change === 'number' ? change.toFixed(2) : '0.00'} (
          {typeof changePercent === 'number' ? changePercent.toFixed(2) : '0.00'}%)
        </div>
      </div>
    </div>
  );
};


// Same component as in the watchlistcontainer  Reference - https://www.reddit.com/r/react/comments/x3wtr3/yet_another_useeffectcausinginfinteloop_when/ 
                                               // Due to error in this section I use this as refernce to fix the infinite loop


const Trending = ({ onSelectStock }) => {
  const [stocksData, setStocksData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);
  const [selectedSymbol, setSelectedSymbol] = useState('');


  const API = import.meta.env.VITE_API_URL || 'http://127.0.0.1:5000';

  useEffect(() => {
    let alive = true;
    const controller = new AbortController();

    const fetchTrending = async () => {
      try {
        setLoading(true);
        setError(null);

        const res = await fetch(`${API}/api/stocks/trending`, {
          credentials: 'include',
          signal: controller.signal
        });
        if (!res.ok) throw new Error(res.statusText);
        const data = await res.json();


         // Transformation step to convert values from API to show

        const transformedData = data.map(stock => ({
        symbol: stock.symbol,
        name: stock.name,
        price: parseFloat(stock.price) || 0,
        change: parseFloat(stock.change || stock.changes || 0),
        changePercent: parseFloat(stock.changePercent) || 0,
        currency: stock.currency || 'USD',
        logo: stock.logo
      }));

        if (alive) setStocksData(transformedData);
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message);
          if (retryCount < 3) {
            setTimeout(() => setRetryCount(c => c + 1), 2 ** retryCount * 1000);
          }
        }
      } finally {
        if (alive) setLoading(false);
      }
    };

    fetchTrending();
    const intervalId = setInterval(fetchTrending, 300_000); // refresh every 5 minutes

    return () => {
      alive = false;
      controller.abort();
      clearInterval(intervalId);
    };
  }, [retryCount, API]);

  const handleStockClick = stock => {
    setSelectedSymbol(stock.symbol);
    onSelectStock(stock);
  };

  // Loading state
  if (loading && stocksData.length === 0) {
    return (
      <div className="max-w-[700px] my-4 border rounded-md">
        <div className="p-4 bg-gray-900 text-white text-center font-bold">
          Trending Stocks
        </div>
        <div className="h-64 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
        </div>
      </div>
    );
  }

  // Error state
  if (error && stocksData.length === 0) {
    return (
      <div className="max-w-[700px] my-4 border rounded-md text-red-500">
        <div className="p-4 bg-gray-900 text-white text-center font-bold">
          Trending Stocks
        </div>
        <div className="h-64 flex flex-col items-center justify-center">
          <p>Error: {error}</p>
          <button
            onClick={() => setRetryCount(0)}
            className="mt-2 px-4 py-2 bg-red-500 text-white rounded"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  // Main render
  return (
    <div className="max-w-[700px] my-4 border rounded-md">
    <div className="p-4 border-b shadow-md bg-gray-900">
      <h2 className="text-xl font-bold text-center text-white">Trending Stocks</h2>
    </div>
    <div className="overflow-y-auto">
      {stocksData.map((stock) => (
        <div
          key={stock.symbol}
          className='p-4 shadow-md hover:bg-gray-100 transition-colors cursor-pointer'
          onClick={() => handleStockClick(stock)}
        >
          <StockItem 
            {...stock}
            isSelected={stock.symbol === selectedSymbol}
          />
        </div>
      ))}
    </div>
  </div>
);
};

export default Trending;
