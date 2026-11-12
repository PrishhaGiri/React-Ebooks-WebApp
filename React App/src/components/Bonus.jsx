import { useContext } from 'react'
import {createContext} from 'react'

//Solution: Context API
const UserContext = createContext();

function Bonus() {
    const name = "Prishha";
  return (
    <>
      <UserContext.Provider value={name}>
        <Parent />
      </UserContext.Provider>
    </>
  )
}

function Parent({}) {
return (
<> 
<h2>Parent </h2>
<Child />
</>
)

}

function Child( {}) {
return (
<>
 <h2>Child</h2>
 <Greet/>;
 </>
)

}

function Greet({}) {
    const name = useContext(UserContext);
    return <h1>Hello {name}!</h1>;

}
export default Bonus;

//Hard to maintain the code
//Error prone, if you forgot to pass the prop to next

//Solution:. Context API: It allows you to share values between components without having to explicitly pass a prop through every level of the tree.