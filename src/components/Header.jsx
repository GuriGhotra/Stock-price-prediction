import React from 'react';
import User from '../assets/user.png';

const Header = ({ onLoginClick }) => { // Accept the prop

  return (
      <div className="container mx-auto max-w-[1240px] sm:px-12 w-full mt-8 tracking-wide text-2xl flex justify-between">
        <h1>
          <span className='text-[#06D6A0] font-bold'>Stock</span> Seer
        </h1>

        {/* Login button */}
        <div 
          className="flex items-center justify-center border border-gray-300 rounded-full hover:bg-black hover:text-white transition-colors group cursor-pointer shadow-lg hover:shadow-md"
          onClick={onLoginClick}
        >
          <img
            src={User}
            alt="User"
            className="w-6 h-6 ml-4 mr-2 group-hover:brightness-0 group-hover:invert transition-colors"
          />
          <button className="py-2 px-4 text-lg cursor-pointer tracking-wider">
            Login
          </button>
        </div>
      </div>
  );
};

export default Header;
