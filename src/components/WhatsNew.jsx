import React from 'react'
import Working from '../assets/working.png'

const VERSION_HISTORY = [
    {
        version: "0.6",
        description: "Work in Progress. Coming soon...zzz"
    },
    {
        version: "0.5",
        description: "Landing Page and functionalities implemented (Not yet working). Coming in future!"
    }

]

const WhatsNew = () => {
    return (
      <div className='space-y-8 p-6 container mx-auto'>
        <h1 className='flex justify-center font-bold text-3xl tracking-wider'>
          What's New?
        </h1>
        <div className='relative max-w-2xl my-16 mx-[20%]'>
          {/* Continuous vertical line */}
          <div className='absolute left-1/2 top-0 bottom-0 w-0.5 bg-gray-300 transform -translate-x-1/2' />
          
          {/* Version entries */}
          {VERSION_HISTORY.map((entry, index) => (
            <div key={index} className='grid grid-cols-2 h-28 items-center relative'>
              {/* Circle on the timeline */}
              <div className="absolute left-1/2 top-1/2 w-4 h-4 bg-blue-500 rounded-full transform -translate-x-1/2 -translate-y-1/2 z-10" />
              <div className='text-right pr-6'>
                v {entry.version}
              </div>
              <div className='pl-6'>
                {entry.description}
              </div>
            </div>
          ))}
          <img src={Working} alt="#" className='w-52 h-52'/>
        </div>
        <div className='flex items-center'>
            
        </div>
      </div>
    )
  }
  

export default WhatsNew