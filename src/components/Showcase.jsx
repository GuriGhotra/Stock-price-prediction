import React from 'react'

const Showcase = () => {
  return (
    <div className='my-6 bg-black w-full h-[400px] text-white'>
        <div className='container mx-auto items-center translate-y-32 translate-x-[35%]'>
            <h1 className='text-3xl tracking-wide'>THE <span className='text-[#06D6A0] tracking-wider'>PRICE PREDICTION</span> PLATFORM</h1>
            <p className='my-8 tracking-wide transform -translate-x-12'>Only platform to give informative predictions (not advisory for financial decisions)</p>
            <button className='bg-[#65558F] my-6 px-6 py-4 rounded-full tracking-wide transform translate-x-40 cursor-pointer hover:bg-[#06D6A0] hover:text-[black] transition duration-400'>Join Platform</button>
        </div>
    </div>
  )
}

export default Showcase