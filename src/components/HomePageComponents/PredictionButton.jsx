import React from 'react'
import {Info} from 'lucide-react'

const PredictionButton = () => {
  return (
    <div className='container mx-auto flex justify-end my-8 tracking-wide'>
        <div class="flex items-center text-sm font-bold p-4 border-t-4 border-teal-400 shadow-lg rounded-2xl" role="alert">
           <Info size={20}/>
            <p className='px-2'>This feature is experimental and for educational purposes only (Doesn't reflect real stock market).</p>
        </div>
        <button className='cursor-pointer bg-[#06D6A0] ml-8 shadow-md p-4 rounded-2xl'>
           Generate Prediction
        </button>
    </div>
  )
}

export default PredictionButton