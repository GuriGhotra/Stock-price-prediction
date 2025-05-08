import React, { useEffect, useState } from 'react'
import { LogOut, House, User } from 'lucide-react'


const Navbar = () => {

  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(null)

  useEffect(() => {
    // Fecthing user data when component mounts
    const fetchUser = async () => {
      try{
        const response = await fetch('/user', {
          credentials: 'include', // Important for cookies
        })

        const data = await response.json()

        if (data.success){
          setUser(data.user)
        }
      } catch (error){
        console.error('Error fetching user data', error)
      } finally {
        setLoading(false)
      }
    }
    fetchUser();
  }, [])

  // Logout Handling
  const handleLogout = async () => {
    try{
      const response = await fetch('/logout', {
        credentials: 'include'
      })

      if(response.ok) {
        window.location.href = '/'
      }
    } catch (error) {
      console.log('Error logging out', error)
    }
  }

// return logic
return (
  <div className='bg-gray-100'>
    {/* Navbar */}
    <nav className="bg-white shadow-lg tracking-wider">
      <div className="max-w-7xl mx-auto px-4 py-4">
        <div className="flex justify-between items-center">
          <h1 className='text-2xl'>
            <span className='text-[#06D6A0] font-bold'>Stock</span> Seer
          </h1>
          <div className="flex gap-4">
            {/* <button className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:text-black cursor-pointer">
              <House size={20}/>
              Home
            </button> */}
            <button className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:text-black cursor-pointer">
              <User size={20}/>
              {loading ? 'Loading...' : user ? user.name : 'Profile'}
            </button>
            
            <button 
              onClick={handleLogout}
              className="px-4 py-2 text-black border-1 hover:text-white rounded-lg hover:bg-red-500 transition duration-400 ease-in flex items-center gap-2 hover:shadow-lg cursor-pointer"
            >
              <LogOut size={20} />
              Logout
            </button>
          </div>
        </div>
      </div>
    </nav>
  </div>
)}

export default Navbar