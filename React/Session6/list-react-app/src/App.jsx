const App = () => {
  let names = ['kunal', 'tushar', 'tanmay'];
  let dishes = ['poha', 'vadapav', 'misal', 'pav bhaji'];
  let flowers = ['zendu', 'rose', 'sunflower', 'lilly'];

  return (
    <div>
      <h2>Dishes: </h2>
      <ol>
        {dishes.map((ele)=>{
          return <li>{ele}</li>
        })}
      </ol>

      <h2>Flowers: </h2>
      <ul>
        {flowers.map((ele) => {
          return <li>{ele}</li>
        })}
      </ul>

        <h1>Names</h1>
      <dl>
        <dt>{names[0]}</dt>
          <dd>Completed MCA</dd>
        <dt>{names[1]}</dt>
          <dd>Completed ITI</dd>
        <dt>{names[2]}</dt>
          <dd>Completed BCom</dd>
      </dl>

    </div>
  )
}

export default App