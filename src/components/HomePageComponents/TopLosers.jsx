// src/HomePageComponents/TopLosers.jsx
import React from 'react';
import StockList from './StockList'

const TopLosers = ({ onSelectStock }) => {
  return (
    <StockList
      title="Top Losers"
      endpoint="/api/stocks/top-losers"
      onSelectStock={onSelectStock}
      refreshInterval={300000} // 5 minutes
    />
  );
};

export default TopLosers;