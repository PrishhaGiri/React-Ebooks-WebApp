import React,{useRef} from 'react'

function Now() {
    const headingRef = React.useRef(null);
    const changeText = () => {
        headingRef.current.textContent = "Hello React!";
    };
  return (
    <>
    <h2 ref={headingRef}>Now</h2>
    <button onClick={changeText}>Change heading</button>
    </>
  )
}

export default Now