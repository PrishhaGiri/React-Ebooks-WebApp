import React from 'react'

function Hero() {
  return (
    <section className='py-16 bg-gray-100'>
    <div className= 'text-center'>
      <h1 className='text-4xl mx-auto'>Welcome to <span className='text-blue-500'>E-books!!</span></h1>
      <p className='text-gray-700 mb-6'>Explore books on technology, programming, spirituality, bussiness and many more. Learn something everyday.</p>
      <button className='bg-blue-600 hover:bg-blue-950 text-white px-4 py-2 rounded-md transition'>Explore E-books</button>

    </div>
    </section>
  )
}

export default Hero