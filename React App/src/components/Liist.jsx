import React from 'react'

function Liist() {
    const user=[
        {id:1, name:"Prishha",age:24 },
        {id:2, name:"Neha",age:23 }
    ]
  return (
    <div>
       {
        user.map((student)=>(
        <div key={student.id}>
            <h2>{student.name}</h2>
            <p>{student.age}</p>
            </div>
       ))
    }  
    </div>
  )
}

export default Liist