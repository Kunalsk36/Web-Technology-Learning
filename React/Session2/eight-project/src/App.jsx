import kajal from './assets/kajal.jpg';
import samantha from './assets/samantha.jpg';

const App = () => {
  return (
    <div>
      <h1>Hello KK!</h1>
      <img src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQfXn_oXKEy19a_7Fg3I50buDdoTQdVp5L4-_lSrvxtkw&s=10" alt="" />
      <img src={kajal} alt="" />
      <img src={samantha} alt="" />
    </div>
  )
}
export default App