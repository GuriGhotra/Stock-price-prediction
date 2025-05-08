import React, { useState, useEffect, useRef } from 'react';
import * as echarts from 'echarts';
import { Loader2 } from 'lucide-react';
import PredictionButton from './PredictionButton';
import Financials from './Financials';
import PredictionChart from './PredictionChart';

const ChartComponent = ({ symbol }) => {
  const [loading, setLoading] = useState(false);
  const [chartData, setChartData] = useState([]);
  const [timeframe, setTimeframe] = useState('1D');
  const [stockInfo, setStockInfo] = useState(null);
  const chartRef = useRef(null);
  const chartInstance = useRef(null);
  const prevSymbolRef = useRef(symbol);

  // Prediction state variables
  const [predictionData, setPredictionData] = useState(null);
  const [predictionLoading, setPredictionLoading] = useState(false);

  // Reset prediction data when symbol changes
  useEffect(() => {
    if (prevSymbolRef.current !== symbol) {
      setPredictionData(null);
      prevSymbolRef.current = symbol;
    }
  }, [symbol]);

  // Initialize chart on first render
  useEffect(() => {
    if (chartRef.current) {
      chartInstance.current = echarts.init(chartRef.current);
    }

    return () => {
      if (chartInstance.current) {
        chartInstance.current.dispose();
        chartInstance.current = null;
      }
    };
  }, []);

  // Fetch price and info from all available sources
  useEffect(() => {
    const fetchStockInfo = async () => {
      if (!symbol) return;
      
      try {
        // API base URL
        const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:5000';
        
        // Sources to check - including the new top-losers endpoint
        const sources = [
          '/api/stocks/watchlist',
          '/api/stocks/trending',
          '/api/stocks/top-earners',
          '/api/stocks/top-losers' // Add the top-losers endpoint
        ];
        
        // Try each source until we find the stock
        for (const source of sources) {
          try {
            const response = await fetch(`${API_URL}${source}`, {
              credentials: 'include'
            });
            
            if (response.ok) {
              const data = await response.json();
              const stockData = data.find(stock => stock.symbol === symbol);
              
              if (stockData) {
                // Ensure all numeric values are converted properly
                const normalizedStock = {
                  ...stockData,
                  price: typeof stockData.price === 'string' ? parseFloat(stockData.price) : stockData.price,
                  change: typeof stockData.change === 'string' ? parseFloat(stockData.change) : stockData.change,
                  changePercent: typeof stockData.changePercent === 'string' ? parseFloat(stockData.changePercent) : stockData.changePercent
                };
                
                setStockInfo(normalizedStock);
                console.log(`Found stock ${symbol} in ${source}`, normalizedStock);
                return; // Exit once found
              }
            }
          } catch (err) {
            console.log(`Error fetching from ${source}:`, err);
            // Continue to next source if there's an error
          }
        }
        
        // If we get here, the stock wasn't found in any source
        console.log(`Stock ${symbol} not found in any source`);
      } catch (error) {
        console.log('Error in stock info fetch process:', error);
      }
    };
    
    fetchStockInfo();
    
    // Set up the interval refresh
    const interval = setInterval(fetchStockInfo, 60000);
    
    // Clear interval on cleanup
    return () => clearInterval(interval);
  }, [symbol]);

  // Fetch data and update chart when symbol or timeframe changes
  useEffect(() => {
    const fetchAndUpdateChart = async () => {
      if (!symbol) return;
      
      try {
        setLoading(true);
        const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:5000';
        const url = new URL(`${API_URL}/api/stocks/historical/${symbol}`);
        url.searchParams.append('timeframe', timeframe);
        
        const response = await fetch(url);
        if (!response.ok) throw new Error('Failed to fetch data');
        
        const data = await response.json();

        // Sorting the date to the right side of the chart
        const sortedDate = data.sort((a,b) => new Date(a.date) - new Date(b.date));

        setChartData(sortedDate);

        // Update chart if we have data and a chart instance
        if (sortedDate.length > 0 && chartInstance.current) {
          const option = {
            tooltip: {
              trigger: 'axis',
              axisPointer: { type: 'cross' }
            },
            xAxis: {
              type: 'category',
              data: sortedDate.map(item => item.date),
              axisLine: {show:false},
              axisTick: {show: false},
              axisLabel: {
                show: false
              }
            },
            yAxis: {
              scale: true,
              position: 'right',
              axisLine: {show:false},
              splitLine: {show: false},
              axisLabel: {
                formatter: value => `$${value.toFixed(2)}`,
              },
              axisTick: {
                show: false,
              }
            },
            grid: {
              left: '0%',
              right: '7%',
              bottom: '10%',
              top: '10%',
            },
            dataZoom: [{
              type: 'inside',
              start: 0,
              end: 100,
              zoomLock: false,
              moveOnMouseMove: true
            }],
            series: [{
              type: 'candlestick',
              data: sortedDate.map(item => [
                item.open,
                item.close,
                item.low,
                item.high
              ]),
              itemStyle: {
                color: '#22c55e',
                color0: '#ef4444',
                borderColor: '#22c55e',
                borderColor0: '#ef4444'
              }
            }]
          };

          chartInstance.current.setOption(option, true);
          chartInstance.current.resize();
        }
      } catch (error) {
        console.error('Error fetching stock data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchAndUpdateChart();
  }, [symbol, timeframe]); // Run when symbol or timeframe changes

  // Handle window resize
  useEffect(() => {
    const handleResize = () => {
      if (chartInstance.current) {
        chartInstance.current.resize();
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handlePredictionData = (data) => {
    setPredictionData(data);
    setPredictionLoading(false);
  };
  
  const handleBeforePrediction = () => {
    setPredictionLoading(true);
  };

  return (
    <div className='w-2/3 p-6 tracking-wide'>
       {/* Header with Title, Price, and Change */}
       <div className="p-6 pb-4">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h2 className='text-xl font-bold mb-2'>{symbol}</h2>
            {stockInfo && (
              <div className="flex flex-col gap-2">
                <span className="text-2xl font-semibold">
                  ${stockInfo.price?.toFixed(2)}
                </span>
                <span className={`text-sm ${
                  stockInfo.change >= 0 ? 'text-green-500' : 'text-red-500'
                }`}>
                  {stockInfo.change >= 0 ? '+' : ''}
                  {stockInfo.change?.toFixed(2)} ({stockInfo.changePercent?.toFixed(2)}%) today
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/*  Chart Component */}
      <div className='rounded-lg bg-white'>
        {loading ? (
          <div className="h-[600px] flex justify-center items-center">
            <div className="text-center">
              <Loader2 className="w-8 h-8 animate-spin mx-auto text-blue-500" />
              <p className="mt-2">Loading chart data...</p>
            </div>
          </div>
        ) : (
          <div 
            ref={chartRef} 
            className="w-full h-[600px]"
          />
        )}
      </div>
      {/*  Timeframe buttons */}
      <div className="flex justify-evenly border-t">
          {['1D', '1W', '1M', '3M', '1Y', 'ALL'].map((tf) => (
            <button
              key={tf}
              onClick={() => setTimeframe(tf)}
              className={`px-12 py-2 my-4 rounded-3xl transition-colors duration-200 ${
                timeframe === tf
                  ? 'bg-gray-400 text-white'
                  : 'hover:bg-gray-200'
              }`}
            >
              {tf}
            </button>
          ))}
        </div>
        {/* External components */}
        <PredictionButton 
        symbol={symbol} 
        onPredictionData={handlePredictionData}
        onBeforeRequest={handleBeforePrediction}
      />
      
      {(predictionData || predictionLoading) && (
        <PredictionChart 
          predictionData={predictionData}
          symbol={symbol}
          isLoading={predictionLoading}
        />
      )}
      
      {/* Only render Financials if stockInfo is available */}
      {stockInfo && (
        <div className="mt-8">
          <Financials 
            selectedStock={stockInfo} 
            key={`financials-${symbol}-${stockInfo.price}`} // Force re-render when data changes
          />
        </div>
      )}
    </div>
  );
};

export default ChartComponent;