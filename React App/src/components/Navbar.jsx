import React from 'react'
import { Link } from 'react-router-dom'
import logo from '../assets/book.jpg'
import { useAuth } from '../context-api/AuthContext'
import Logout from './Logout'


  function Navbar() {
    const {token}=useAuth()
  return (
    <nav className='sticky top-0 z-50 shadow-md bg-white'>
      <div className='max-w-7xl mx-auto px-0 h-16 flex items-center justify-between'>
        <img src={logo} alt="logo" className='h-14 w-25'/>
      <div className='flex items-center gap-8'>
        <Link to="/" className='text-gray-700 hover:text-blue-500 font-medium transition'>Home</Link>
        <Link to="/course" className='text-gray-700 hover:text-blue-500 font-medium transition'>Courses</Link>
         {
          token?(<Logout/>):(
             <Link to="/" className=' bg-blue-600 text-white rounded-md hover:bg-blue-800 px-3 py-1 font-medium transition'>Login</Link>
          )
         }
      </div>
      </div>
    </nav>
  )
}
export default Navbar
