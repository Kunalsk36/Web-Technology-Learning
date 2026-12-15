const Button = (obj) => {
  return (
    <div>
        <button style={{
            color: 'white',
            backgroundColor: 'red',
            fontSize: 30,
            padding: "10px 20px",
            borderRadius: 10
        }}>Click {obj.name} {obj.sirname}!</button>
    </div>
  )
}

export default Button