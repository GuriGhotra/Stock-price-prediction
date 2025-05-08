import React from 'react'
import { Star, Flame, ChartNoAxesColumnIncreasing,ChartNoAxesColumnDecreasing, Newspaper} from 'lucide-react'

const SubNavbar = ({activeView, setActiveView}) => {
  return (
    <div className='max-w-[800px] container mx-auto'>
        <div className='flex gap-6 mt-6 items-center justify-evenly'>
            <button className='py-4 px-2 flex items-center gap-2 cursor-pointer hover:bg-gray-200 rounded-xl transition duration-300 ease-in-out'
                    onClick={ () => setActiveView('watchlist')}>
                <Star size={20}/>
                My watchlist
            </button>
            <button className='py-4 px-2 flex items-center gap-2 cursor-pointer hover:bg-gray-200 rounded-xl transition duration-300 ease-in-out'
                    onClick={ () => setActiveView('trending')}>
                <Flame size={20}/>
                Trending
            </button>
            <button className='py-4 px-2 flex items-center gap-2 cursor-pointer hover:bg-gray-200 rounded-xl transition duration-300 ease-in-out'
                    onClick={ () => setActiveView('top-earners')}>
                <ChartNoAxesColumnIncreasing size={20} />
                Top Earners
            </button>
            <button className='py-4 px-2 flex items-center gap-2 cursor-pointer hover:bg-gray-200 rounded-xl transition duration-300 ease-in-out'
                    onClick={ () => setActiveView('top-losers')}>
                <ChartNoAxesColumnDecreasing size={20} />
                Top Losers
            </button>
            <button className='flex items-center gap-2 cursor-not-allowed'>
                <Newspaper size={20} />
                News <span className='font-bold'>(Coming Soon)</span>
            </button>
         
        </div>
    </div>
  )
}

export default SubNavbar