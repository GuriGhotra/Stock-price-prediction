import React, {useState} from 'react';
import { LogOut } from 'lucide-react'
import Navbar from './HomePageComponents/Navbar';
import SubNavbar from './HomePageComponents/SubNavbar';
import WatchListItems from './HomePageComponents/WatchListItems';
import ChartComponent from './HomePageComponents/ChartComponent';


const HomePage = () => {

  const [selectStock, setSelectStock] = useState(null)

  return (
    <div className='min-h-screen overflow-hidden'>
        <Navbar />
        <SubNavbar />
        <div className="flex my-4">
          <div className='flex-1'>
            <WatchListItems onSelectStock={setSelectStock} />
          </div>
          {selectStock ? (
            <ChartComponent symbol={selectStock.symbol} />
          ) : (
            <div className="p-6">
              <h2 className="text-xl font-bold tracking-wider mb-4 text-center">Select a stock to view the chart</h2>
            </div>
          )}
      </div>
    </div>
  );
};

export default HomePage;