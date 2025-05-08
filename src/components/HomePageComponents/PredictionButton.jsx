import React, { useState } from 'react';
import { Info, Loader2 } from 'lucide-react';

const PredictionButton = ({ symbol, onPredictionData, onBeforeRequest }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [lastSymbol, setLastSymbol] = useState(null);

  // Function to get the correct API URL
  const getApiBaseUrl = () => {
    return import.meta.env.VITE_API_URL || 'http://127.0.0.1:5000';
  };

  const handleGeneratePrediction = async () => {
    if (!symbol) {
      setError('No stock selected');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      
      // Call onBeforeRequest to notify parent that request is starting
      if (onBeforeRequest) {
        onBeforeRequest();
      }
      
      const apiBaseUrl = getApiBaseUrl();
      const response = await fetch(`${apiBaseUrl}/api/prediction/${symbol}`, {
        credentials: 'include'
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `Request failed with status: ${response.status}`);
      }
      
      const predictionData = await response.json();

      // Updating the symbol
       setLastSymbol(symbol);
      
      // Pass prediction data to parent component
      if (onPredictionData) {
        onPredictionData(predictionData);
      }
      
    } catch (err) {
      console.error('Prediction error:', err);
      setError(err.message);
      
      // Pass null to indicate prediction failed
      if (onPredictionData) {
        onPredictionData(null);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className='container mx-auto flex justify-end my-8 tracking-wide'>
      <div className="flex items-center text-sm font-bold p-4 border-t-4 border-teal-400 shadow-lg rounded-2xl" role="alert">
        <Info size={20}/>
        <p className='px-2'>This feature is experimental and for educational purposes only (Doesn't reflect real stock market).</p>
      </div>
      
      {error && (
        <div className="ml-4 p-2 bg-red-100 border border-red-400 text-red-700 rounded flex items-center">
          <span className="text-sm">{error}</span>
        </div>
      )}
      
      <button 
        className='cursor-pointer relative overflow-hidden bg-[#06D6A0] ml-8 shadow-lg p-4 rounded-2xl group'
        onClick={handleGeneratePrediction}
        disabled={loading}
      >
        {/* Subtle background texture */}
        <span className='w-32 h-32 rotate-45 translate-x-12 -translate-y-2 absolute left-0 top-0 bg-white opacity-[3%]'></span>
        
        {/* Animated sweep effect */}
        <span className='absolute top-0 left-0 w-48 h-48 -mt-1 transition-all duration-300 ease-in-out rotate-45 -translate-x-56 -translate-y-16 bg-white opacity-100 group-hover:-translate-x-8'></span>
        
        {/* Text content */}
        <span className='relative z-10 text-white transition-colors duration-400 ease-in-out group-hover:text-black tracking-wide flex items-center'>
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Processing...
            </>
          ) : (
            'Generate Prediction'
          )}
        </span>
      </button>
    </div>
  );
};

export default PredictionButton;