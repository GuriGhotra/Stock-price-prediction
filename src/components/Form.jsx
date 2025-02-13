import React, { useCallback } from 'react';
import Google from '../assets/google-symbol.png';
import Guest from '../assets/guest.png';
import { X } from 'lucide-react';

const Form = ({ isVisibile, onClose }) => {
  // Handler for Google login
  const handleGoogleLogin = useCallback(async () => {
    try {
        const response = await fetch(`${import.meta.env.VITE_API_URL}/login/google`, {
            method: 'GET',
            credentials: 'include',
            headers: {
                'Accept': 'application/json',
            }
        });
        const data = await response.json();
        
        if (data.auth_url) {
            window.location.href = data.auth_url;
        }
    } catch (error) {
        console.error('Error initiating Google login:', error);
    }
}, []);

  // Handler for Guest login
  const handleGuestLogin = useCallback(async () => {
    try {
        const guestId = 'guest_' + Math.random().toString(36).substr(2, 9);
        
        const response = await fetch(`${import.meta.env.VITE_API_URL}/login/guest`, {  // Changed to HTTP
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            credentials: 'include',
            body: JSON.stringify({ guest_id: guestId })
        });

        const data = await response.json();
        console.log('Guest login response:', data);
        
        if (response.ok) {
            onClose();
            // Handle successful login here
        }
    } catch (error) {
        console.error('Error logging in as guest:', error);
    }
}, [onClose]);

  if (!isVisibile) return null;

  return (
    <div className='fixed inset-0 flex items-center justify-center z-50'>
      <div className='relative max-w-[500px] bg-white p-6 rounded-2xl shadow-lg'>
        {/* Close button remains the same */}
        <button 
          className='absolute top-4 right-4 p-2 rounded-full hover:bg-gray-100 transition duration-200'
          onClick={onClose}
        >
          <X size={20} className="text-gray-500 hover:text-gray-700" />
        </button>

        {/* Title and lines remain the same */}
        <div className='flex justify-center py-4'>
          <h1 className='tracking-wider text-xl'>Sign In</h1>
        </div>

        <div className="flex justify-center items-center gap-4 my-4 px-16">
          <div className="w-24 h-px bg-black" />
          <span className="text-gray-500 text-sm">with</span>
          <div className="w-24 h-px bg-black" />
        </div>

        {/* Google login button */}
        <div className="flex justify-center px-8 my-6">
          <div 
            onClick={handleGoogleLogin}
            className='flex items-center justify-center w-full max-w-sm border border-gray-300 rounded-full shadow-lg hover:bg-black hover:text-white transition duration-300 group cursor-pointer'
          >
            <img 
              src={Google} 
              alt="Google" 
              className='w-6 h-6 ml-4 mr-2 group-hover:brightness-0 group-hover:invert transition duration-300' 
            />
            <span className='py-3 px-4 text-center tracking-wider'>
              Sign in with Google
            </span>
          </div>
        </div>

        {/* OR Section */}
        <div className='container mx-auto flex justify-center my-6 md:w-1/2'>
          <h1 className='tracking-wide font-bold'>OR</h1>
        </div>

        {/* Guest login button */}
        <div className="flex justify-center px-8 my-8">
          <div 
            onClick={handleGuestLogin}
            className='flex items-center justify-center w-full max-w-sm border border-gray-300 rounded-full shadow-lg hover:bg-black hover:text-white transition duration-300 group cursor-pointer'
          >
            <img 
              src={Guest} 
              alt="Guest" 
              className='w-6 h-6 ml-4 mr-2 group-hover:brightness-0 group-hover:invert transition duration-300' 
            />
            <span className='py-3 px-4 text-center tracking-wider'>
              Log in as Guest
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Form;