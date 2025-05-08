import React, { useState, useEffect } from 'react';
import { Loader2, AlertCircle, TrendingUp, BarChart4, PieChart, ImageDown } from 'lucide-react';

// Reference - In this component for the implementation using the API financial route is being implemented with the help of AI due to lack of resources.

// UTILITY COMPONENTS

/**
 * Displays a single financial metric with formatting
 */
const FinancialMetric = ({ label, value, isPercentage, isCurrency, isPositive, isBold }) => {
  // Handle null/undefined values
  if (value === null || value === undefined) {
    return (
      <div className="p-3 rounded-lg flex flex-col">
        <span className="text-sm">{label}</span>
        <span className="text-gray-500">N/A</span>
      </div>
    );
  }

  // Format value based on type
  let formattedValue = value;
  if (isPercentage) {
    formattedValue = `${(value * 100).toFixed(2)}%`;
  } else if (isCurrency) {
    // Format large numbers with B for billions, M for millions
    if (Math.abs(value) >= 1_000_000_000) {
      formattedValue = `$${(value / 1_000_000_000).toFixed(2)}B`;
    } else if (Math.abs(value) >= 1_000_000) {
      formattedValue = `$${(value / 1_000_000).toFixed(2)}M`;
    } else {
      formattedValue = `$${value.toFixed(2)}`;
    }
  } else if (typeof value === 'number') {
    formattedValue = value.toFixed(2);
  }

  // Determine color for values that can be positive/negative
  const colorClass = isPositive === undefined 
    ? 'text-black' 
    : isPositive ? 'text-[#06D6A0]' : 'text-red-500';

  return (
    <div className="p-3 rounded-lg flex flex-col">
      <span className="text-sm">{label}</span>
      <span className={`${colorClass} ${isBold ? 'font-bold text-lg' : ''}`}>
        {formattedValue}
      </span>
    </div>
  );
};

//
// CONTENT SECTIONS
//

/**
 * Company profile information section
 */
const CompanyProfile = ({ profile, isLoading }) => {

  const [imageError, setImageError] = useState(false)

  if (isLoading || !profile) {
    return (
      <div className="p-4 rounded-lg animate-pulse mb-6 h-48">
        <div className="h-4 rounded w-1/2 mb-4"></div>
        <div className="h-3 rounded w-full mb-2"></div>
        <div className="h-3 rounded w-full mb-2"></div>
        <div className="h-3 rounded w-3/4"></div>
      </div>
    );
  }

  return (
    <div className="p-4 rounded-lg mb-6">
      {/* Company header with logo */}
      <div className="flex items-center mb-4 bg-gray-800 text-white p-6 rounded-xl">
        {profile.image && !imageError ? (
          <img 
            src={profile.image} 
            alt={profile.companyName} 
            className="w-12 h-12 mr-4"
            onError={() => setImageError(true)}
          />
        ) : (
          <div className="w-12 h-12 rounded-full flex items-center justify-center font-bold mr-4">
          {profile.symbol?.[0] || ''}
        </div>
        )}
        <div>
          <h3 className="font-bold text-lg">{profile.companyName || 'N/A'}</h3>
          <div className="text-sm">
            {profile.exchange}: {profile.symbol} | {profile.sector} | {profile.industry}
          </div>
        </div>
      </div>
      
      {/* Company description with gray background */}
      <p className="text-sm mb-4 p-3 bg-gray-100 rounded-lg">
        {profile.description || 'No company description available.'}
      </p>
      
      {/* Company details in two columns */}
      <div className="grid grid-cols-2 gap-4 text-sm">
        <div>
          <div className="mb-2">
            <span className='font-bold'>CEO: </span>
            <span>{profile.ceo || 'N/A'}</span>
          </div>
          <div className="mb-2">
            <span className='font-bold'>Employees: </span>
            <span>{profile.fullTimeEmployees ? profile.fullTimeEmployees.toLocaleString() : 'N/A'}</span>
          </div>
        </div>
        <div>
          <div className="mb-2">
            <span className='font-bold'>Website: </span>
            <a href={profile.website} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">
              {profile.website ? profile.website.replace(/^https?:\/\/(www\.)?/, '') : 'N/A'}
            </a>
          </div>
          <div>
            <span className='font-bold'>Founded: </span>
            <span>{profile.ipoDate ? new Date(profile.ipoDate).getFullYear() : 'N/A'}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Financial summary metrics grid
 */
const FinancialSummary = ({ financialData, isLoading }) => {
  if (isLoading || !financialData || !financialData.key_metrics) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {[...Array(8)].map((_, index) => (
          <div key={index} className="p-3 rounded-lg h-16">
            <div className="h-3 w-20 rounded mb-2"></div>
            <div className="h-5 w-16 rounded"></div>
          </div>
        ))}
      </div>
    );
  }

  const metrics = financialData.key_metrics;
  const profile = financialData.profile || {};
  
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
      <FinancialMetric label="Market Cap" value={profile.mktCap} isCurrency isBold />
      <FinancialMetric label="P/E Ratio" value={metrics.peRatio} />
      <FinancialMetric label="EPS (TTM)" value={metrics.netIncomePerShare} isCurrency />
      <FinancialMetric label="Dividend Yield" value={profile.lastDiv / profile.price} isPercentage isPositive />
      <FinancialMetric label="ROE" value={metrics.roe} isPercentage isPositive={metrics.roe > 0} />
      <FinancialMetric label="Profit Margin" value={metrics.netProfitMargin} isPercentage isPositive={metrics.netProfitMargin > 0} />
      <FinancialMetric label="Debt to Equity" value={metrics.debtToEquity} isPositive={metrics.debtToEquity < 1} />
      <FinancialMetric label="Beta" value={profile.beta} />
    </div>
  );
};

/**
 * Quarterly financial statements in table format
 */
const QuarterlyFinancials = ({ financialData, isLoading, type }) => {
  if (isLoading || !financialData) {
    return (
      <div className="overflow-x-auto mb-6">
        <div className="animate-pulse h-64 rounded-lg"></div>
      </div>
    );
  }

  // Select data and headers based on statement type
  let data = [];
  let headers = ['Date'];
  
  if (type === 'income') {
    data = financialData.income_statement || [];
    headers = [...headers, 'Revenue', 'Gross Profit', 'Operating Income', 'Net Income'];
  } else if (type === 'balance') {
    data = financialData.balance_sheet || [];
    headers = [...headers, 'Total Assets', 'Total Liabilities', 'Total Equity', 'Cash & Equiv.'];
  } else if (type === 'cash_flow') {
    data = financialData.cash_flow || [];
    headers = [...headers, 'Operating CF', 'Investing CF', 'Financing CF', 'Net CF'];
  }

  // Display message if no data available
  if (!data || data.length === 0) {
    return (
      <div className="p-4 rounded-lg text-center mb-6">
        <AlertCircle className="mx-auto h-8 w-8 mb-2" />
        <p>No {type} statement data available</p>
      </div>
    );
  }

  // Get values based on statement type and column name
  const getValue = (item, column) => {
    if (column === 'Date') {
      // Format date: 2023-03-31 -> Q1 2023
      const date = new Date(item.date);
      const quarters = ['Q1', 'Q2', 'Q3', 'Q4'];
      const quarter = quarters[Math.floor(date.getMonth() / 3)];
      return `${quarter} ${date.getFullYear()}`;
    }
    
    // Map column names to data fields based on statement type
    const fieldMappings = {
      income: {
        'Revenue': 'revenue',
        'Gross Profit': 'grossProfit',
        'Operating Income': 'operatingIncome',
        'Net Income': 'netIncome'
      },
      balance: {
        'Total Assets': 'totalAssets',
        'Total Liabilities': 'totalLiabilities',
        'Total Equity': 'totalStockholdersEquity',
        'Cash & Equiv.': 'cashAndCashEquivalents'
      },
      cash_flow: {
        'Operating CF': 'netCashProvidedByOperatingActivities',
        'Investing CF': 'netCashUsedForInvestingActivites',
        'Financing CF': 'netCashUsedProvidedByFinancingActivities',
        'Net CF': 'netChangeInCash'
      }
    };
    
    const fieldName = fieldMappings[type]?.[column];
    return fieldName ? item[fieldName] : 'N/A';
  };

  // Format financial values
  const formatValue = (value, column) => {
    if (column === 'Date') return value;
    if (value === null || value === undefined || value === 'N/A') return 'N/A';
    
    // Format in millions or billions
    if (Math.abs(value) >= 1_000_000_000) {
      return `$${(value / 1_000_000_000).toFixed(2)}B`;
    } else if (Math.abs(value) >= 1_000_000) {
      return `$${(value / 1_000_000).toFixed(2)}M`;
    } else {
      return `$${value.toFixed(2)}`;
    }
  };

  return (
    <div className="overflow-x-auto mb-6">
      <table className="min-w-full rounded-lg overflow-hidden">
        <thead>
          <tr>
            {headers.map((header, index) => (
              <th key={index} className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-700">
          {data.map((item, rowIndex) => (
            <tr key={rowIndex} className="hover:bg-gray-700 hover:text-white transition-all ease-in-out">
              {headers.map((column, colIndex) => (
                <td key={colIndex} className="px-4 py-3 whitespace-nowrap text-sm">
                  {formatValue(getValue(item, column), column)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

//
// MAIN COMPONENT
//

/**
 * Main Financials component that displays financial information for a selected stock
 */
const Financials = ({ selectedStock }) => {
  // State management
  const [financialData, setFinancialData] = useState(null);
  const [earningsData, setEarningsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('summary');

  // Get API base URL from environment or default
  const getApiBaseUrl = () => import.meta.env.VITE_API_URL || 'http://127.0.0.1:5000';

  // Fetch financial data when selected stock changes
  useEffect(() => {
    const fetchFinancialData = async () => {
      if (!selectedStock?.symbol) return;
      
      try {
        setLoading(true);
        setError(null);
        
        const apiBaseUrl = getApiBaseUrl();
        console.log(`Fetching financial data for ${selectedStock.symbol}`);
        
        // Fetch financial data
        const response = await fetch(`${apiBaseUrl}/api/financials/${selectedStock.symbol}`, {
          credentials: 'include'
        });
        
        if (!response.ok) throw new Error(`Failed to fetch financial data: ${response.status}`);
        
        const data = await response.json();
        console.log("Financial data received");
        setFinancialData(data);
        
        // Fetch earnings data
        const earningsResponse = await fetch(`${apiBaseUrl}/api/earnings/${selectedStock.symbol}`, {
          credentials: 'include'
        });
        
        if (earningsResponse.ok) {
          const earnings = await earningsResponse.json();
          setEarningsData(earnings);
        }
      } catch (error) {
        console.error('Error fetching financial data:', error);
        setError(error.message);
      } finally {
        setLoading(false);
      }
    };
    
    fetchFinancialData();
  }, [selectedStock]);

  // Display appropriate messages based on state
  if (!selectedStock) {
    return <div className="p-8 text-center">Please select a stock to view financial information.</div>;
  }

  if (error && !financialData) {
    return (
      <div className="p-8 text-center">
        <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
        <h3 className="text-xl font-bold mb-2">Error Loading Financial Data</h3>
        <p className="text-gray-400 mb-4">{error}</p>
        <button 
          onClick={() => setLoading(true)} 
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
        >
          Retry
        </button>
      </div>
    );
  }

  if (loading && !financialData) {
    return (
      <div className="p-8 flex flex-col items-center justify-center">
        <Loader2 className="h-12 w-12 text-blue-500 animate-spin mb-4" />
        <p>Loading financial data for {selectedStock.symbol}...</p>
      </div>
    );
  }

  // Render content based on active tab
  const renderTabContent = () => {
    switch (activeTab) {
      case 'summary':
        return (
          <>
            <CompanyProfile profile={financialData?.profile} isLoading={loading} />
            <h3 className="text-xl font-bold mb-4">Financial Highlights</h3>
            <FinancialSummary financialData={financialData} isLoading={loading} />
          </>
        );
      case 'income':
        return (
          <>
            <h3 className="text-xl font-bold mb-4">Quarterly Income Statement</h3>
            <QuarterlyFinancials financialData={financialData} isLoading={loading} type="income" />
          </>
        );
      case 'balance':
        return (
          <>
            <h3 className="text-xl font-bold mb-4">Quarterly Balance Sheet</h3>
            <QuarterlyFinancials financialData={financialData} isLoading={loading} type="balance" />
          </>
        );
      case 'cash':
        return (
          <>
            <h3 className="text-xl font-bold mb-4">Quarterly Cash Flow</h3>
            <QuarterlyFinancials financialData={financialData} isLoading={loading} type="cash_flow" />
          </>
        );
      default:
        return null;
    }
  };

  // Main component render
  return (
    <div className="p-4 max-w-6xl mx-auto">
      <h2 className="text-2xl font-bold mb-6">
        Financial Information: {selectedStock.name} ({selectedStock.symbol})
      </h2>

      {/* Navigation tabs */}
      <div className="flex border-b border-gray-700 mb-6 overflow-x-auto">
        {[
          { id: 'summary', label: 'Summary', icon: null },
          { id: 'income', label: 'Income Statement', icon: <TrendingUp className="h-4 w-4 mr-2" /> },
          { id: 'balance', label: 'Balance Sheet', icon: <BarChart4 className="h-4 w-4 mr-2" /> },
          { id: 'cash', label: 'Cash Flow', icon: <PieChart className="h-4 w-4 mr-2" /> }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 flex items-center ${
              activeTab === tab.id ? 'border-b-2 border-blue-500 text-blue-500' : 'text-gray-400'
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {renderTabContent()}
    </div>
  );
};

export default Financials;