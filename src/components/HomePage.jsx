import React, { useState, useCallback } from 'react';
import Navbar from './HomePageComponents/Navbar';
import SubNavbar from './HomePageComponents/SubNavbar';
import WatchListItems from './HomePageComponents/WatchListItems';
import ChartComponent from './HomePageComponents/ChartComponent';
import Trending from './HomePageComponents/Trending';
import TopEarners from './HomePageComponents/TopEarners';
import TopLosers from './HomePageComponents/TopLosers';

const HomePage = () => {
  const [selectStock, setSelectedStock] = useState(null);
  const [activeView, setActiveView] = useState('watchlist');

  // Keep this function simple to avoid rerender issues
  const handleSelectStock = useCallback(stock => {
    setSelectedStock(stock);
  }, []);


  const renderContent = () => {
    switch (activeView) {
      case 'trending':
        return <Trending onSelectStock={handleSelectStock} />;
      case 'top-earners':
        return <TopEarners onSelectStock={handleSelectStock} />;
      case 'top-losers': 
        return <TopLosers onSelectStock={handleSelectStock} />;
      default: 
        return <WatchListItems onSelectStock={handleSelectStock} />;
    }
  };

  return (
    <div className='min-h-screen overflow-hidden'>
      <Navbar />
      <SubNavbar activeView={activeView} setActiveView={setActiveView} />
      <div className="flex my-4">
        <div className='flex-1'>
          {/* Simple static component call to avoid rerenders */}
          {renderContent()}
        </div>
        {selectStock ? (
          <ChartComponent symbol={selectStock.symbol} />
        ) : (
          <div className="p-6">
            <h2 className="text-xl font-bold tracking-wider mb-4 text-center">
              Select a stock to view the chart
            </h2>
          </div>
        )}
      </div>
    </div>
  );
};

export default HomePage;