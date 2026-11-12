// import React from 'react'

// function Event() {
//     const handleClick = () => {
//         alert("Welcome!");
//     };
//   return (
//     <div>
//         <button onClick={handleClick}>Click Me</button>
//     </div>
//   )
// }
// export default Event

import React from 'react'

function Event() {
    const handleMourseOver =()=> {
    alert("Hi!!")
    }
  return (
    <div onMouseOver={handleMourseOver}> Mourse Move Here</div>
  )
}


export default Event