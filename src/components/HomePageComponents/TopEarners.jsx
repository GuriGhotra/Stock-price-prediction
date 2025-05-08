import React from 'react';
import StockList from './StockList';

const TopEarners = ({ onSelectStock }) => {
  return (
    <StockList
      title="Top Earners"
      endpoint="/api/stocks/top-earners"
      onSelectStock={onSelectStock}
      refreshInterval={300000} // 5 minutes
    />
  );
};

export default TopEarners;