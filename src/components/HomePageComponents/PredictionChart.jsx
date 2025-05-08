import React, { useEffect, useRef } from 'react';
import * as echarts from 'echarts';
import { Loader2 } from 'lucide-react';

const PredictionChart = ({ predictionData, symbol, isLoading }) => {
  const chartRef = useRef(null);
  const chartInstance = useRef(null);

  // Handle window resize
  useEffect(() => {
    const handleResize = () => {
      if (chartInstance.current) {
        chartInstance.current.resize();
      }
    };
    
    window.addEventListener('resize', handleResize);
    
    return () => {
      window.removeEventListener('resize', handleResize);
      if (chartInstance.current) {
        chartInstance.current.dispose();
        chartInstance.current = null;
      }
    };
  }, []);
  
  // Reset chart instance when symbol changes
  useEffect(() => {
    if (chartInstance.current) {
      chartInstance.current.dispose();
      chartInstance.current = null;
    }
  }, [symbol]);

  // Update chart when prediction data changes
  useEffect(() => {
    if (!predictionData || !chartRef.current) {
      return;
    }

    // Initialize chart if not already created
    if (!chartInstance.current) {
      chartInstance.current = echarts.init(chartRef.current);
    }

    // Calculate dates for x-axis
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const formatDate = (date) => {
      return date.toISOString().split('T')[0];
    };
    
    // Create chart options
    const option = {
      title: {
        text: `${symbol} Price Prediction`,
        left: 'center',
        top: 10
      },
      tooltip: {
        trigger: 'axis',
        formatter: function(params) {
          const date = params[0].axisValue;
          const price = params[0].data;
          
          if (date === formatDate(tomorrow)) {
            return `<strong>Prediction (${date})</strong><br/>
                    Price: $${price.toFixed(2)}<br/>
                    Change: ${predictionData.price_change >= 0 ? '+' : ''}$${predictionData.price_change.toFixed(2)} (${predictionData.price_change_pct.toFixed(2)}%)`;
          }
          
          return `<strong>${date}</strong><br/>Price: $${price.toFixed(2)}`;
        }
      },
      xAxis: {
        type: 'category',
        data: [formatDate(today), formatDate(tomorrow)],
        axisLabel: {
          formatter: '{value}'
        }
      },
      yAxis: {
        type: 'value',
        scale: true,
        axisLabel: {
          formatter: '${value}'
        },
        splitLine: {
          lineStyle: {
            type: 'dashed'
          }
        }
      },
      series: [
        {
          name: 'Stock Price',
          type: 'line',
          data: [predictionData.current_price, predictionData.predicted_price],
          lineStyle: {
            width: 3,
            color: predictionData.price_change >= 0 ? '#06D6A0' : '#FF5A5F',
            type: 'solid'
          },
          symbol: 'circle',
          symbolSize: 10,
          itemStyle: {
            color: (params) => {
              return params.dataIndex === 0 ? '#3273f6' : 
                     (predictionData.price_change >= 0 ? '#06D6A0' : '#FF5A5F');
            }
          },
          markPoint: {
            symbol: 'pin',
            symbolSize: 40,
            data: [
              {
                name: 'Prediction',
                coord: [formatDate(tomorrow), predictionData.predicted_price],
                value: predictionData.predicted_price.toFixed(2),
                itemStyle: {
                  color: predictionData.price_change >= 0 ? '#06D6A0' : '#FF5A5F'
                }
              }
            ]
          },
          markArea: {
            silent: true,
            itemStyle: {
              opacity: 0.1,
              color: predictionData.price_change >= 0 ? '#06D6A0' : '#FF5A5F'
            },
            data: [
              [
                {
                  name: 'Prediction Zone',
                  xAxis: formatDate(today)
                },
                {
                  xAxis: formatDate(tomorrow)
                }
              ]
            ]
          }
        }
      ],
      grid: {
        left: '5%',
        right: '5%',
        bottom: '15%',
        top: '15%',
        containLabel: true
      }
    };

    // Set chart options
    chartInstance.current.setOption(option);
  }, [predictionData, symbol]);

  // Show loading state if no prediction data yet
  if (isLoading) {
    return (
      <div className="w-full h-64 flex items-center justify-center bg-white rounded-lg shadow-lg">
        <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
        <p className="ml-2">Generating prediction...</p>
      </div>
    );
  }

  // If we have no prediction data and aren't loading, don't render anything
  if (!predictionData) {
    return null;
  }

  return (
    <div className="mt-6 bg-white rounded-lg shadow-lg p-6">
      {/* Prediction summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="p-3 bg-gray-50 rounded-lg">
          <p className="text-gray-500 text-sm">Current Price</p>
          <p className="font-bold text-xl">${predictionData.current_price.toFixed(2)}</p>
        </div>
        <div className="p-3 bg-gray-50 rounded-lg">
          <p className="text-gray-500 text-sm">Predicted Price</p>
          <p className="font-bold text-xl">${predictionData.predicted_price.toFixed(2)}</p>
        </div>
        <div className="p-3 bg-gray-50 rounded-lg">
          <p className="text-gray-500 text-sm">Change</p>
          <p className={`font-bold text-xl ${predictionData.price_change >= 0 ? 'text-green-600' : 'text-red-600'}`}>
            {predictionData.price_change >= 0 ? '+' : ''}${predictionData.price_change.toFixed(2)}
          </p>
        </div>
        <div className="p-3 bg-gray-50 rounded-lg">
          <p className="text-gray-500 text-sm">Change %</p>
          <p className={`font-bold text-xl ${predictionData.price_change >= 0 ? 'text-green-600' : 'text-red-600'}`}>
            {predictionData.price_change >= 0 ? '+' : ''}{predictionData.price_change_pct.toFixed(2)}%
          </p>
        </div>
      </div>
      
      {/* Chart container */}
      <div 
        ref={chartRef} 
        style={{ width: '100%', height: '300px' }} 
      ></div>
      
      {/* Prediction date info */}
      <div className="mt-4 text-center text-sm text-gray-500">
        Prediction for: {new Date(new Date().setDate(new Date().getDate() + 1)).toLocaleDateString()}
        <br />
        Generated by - LSTM + Transformer Model
      </div>
    </div>
  );
};

export default PredictionChart;