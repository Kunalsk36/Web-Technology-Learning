import antman from "./assets/ant-man.avif";
import blackpanther from "./assets/black-panther.jpg";
import blackwidow from "./assets/black-widow.jpg";
import hawkey from "./assets/hawkey.jpg";
import hulk from "./assets/hulk.jpg";
import thor from "./assets/thor.jpg";
import ironman from "./assets/iron-man.avif";
import loki from "./assets/loki.jpg";
import "./App.css";
import spiderman from "./assets/spider-man-bnd.jpg";
import wanda from "./assets/wanda.jpg";
import wintersoldier from "./assets/Winter-Soldier.avif";
import wolverine from "./assets/wolverine.jpg";

const App = () => {
  return (
    <div style={{backgroundColor: "black"}}>
      <h1 style={{textAlign: "center", backgroundColor: "red", color: "white"}}>Marvel</h1>
      <section style={{display:"flex", alignItems: "center", flexDirection: "column", justifyContent: "center"}}> 
        <div style={{padding: "10px", display: "flex", gap: "10px"}}>
          <img src={ironman} alt="" style={{height: "200px", border: "2px solid maroon"}}/>
          <img src={thor} alt="" style={{height: "200px", border: "2px solid rgb(0, 136, 143)"}}/>
          <img src={hulk} alt="" style={{height: "200px", border: "2px solid rgb(18, 96, 0)"}}/>
          <img
            src="https://preview.redd.it/a-rant-about-falcon-v0-081bwevss43h1.jpg?width=638&format=pjpg&auto=webp&s=01c841dd590406d13864a012c06fb6bcd833ae08"
            alt="" style={{height: "200px", border: "2px solid", borderTopColor: "red", borderBottomColor: "red", borderLeftColor: "white", borderRightColor: "white"}}
          />
        </div>
        <div style={{padding: "10px", display: "flex", gap: "10px"}}>
          <img
            src="https://ew.com/thmb/5jcRx4t5z4Rlh1LxH-Pyc5WmgdM=/1500x0/filters:no_upscale():max_bytes(150000):strip_icc()/Spider-Man-3-102924-f5a9e6b7993a4618bdcdf1c41f05ec4e.jpg"
            alt="" style={{height: "200px"}}
          />
          <img
            src="https://dynamicsplus.wordpress.com/wp-content/uploads/2012/11/the-amazing-spider-man-2012-movie-poster-21.jpg"
            alt="" style={{height: "200px"}}
          /> 
          <img src={spiderman} alt="" style={{height: "200px"}}/>
          <img
            src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQf2xt4izTJy1Jje87MwvUEveSMA4ywO-a3t9qJq8CldoCd6OSwlwus0wic&s=10"
            alt="" style={{height: "200px"}}
          />
        </div>
        <div style={{padding: "10px", display: "flex", gap: "10px"}}>
          <img src={blackwidow} alt="" style={{height: "200px"}}/>
          <img src={hawkey} alt="" style={{height: "200px"}}/>
          <img
            src="https://mediaproxy.tvtropes.org/width/1200/https://static.tvtropes.org/pmwiki/pub/images/c09857a7_bae2_4268_aabd_d3f50edb5fdf.jpeg"
            alt="" style={{height: "200px"}}
          />
          <img src={wanda} alt="" style={{height: "200px"}}/>
        </div>
        <div style={{padding: "10px", display: "flex", gap: "10px"}}>
          <img src={loki} alt="" style={{height: "200px"}}/>
          <img src={blackpanther} alt="" style={{height: "200px"}}/>
          <img src={antman} alt="" style={{height: "200px"}}/>
          <img src={wintersoldier} alt="" style={{height: "200px"}}/>
        </div>
        <div style={{padding: "10px", display: "flex", gap: "10px"}}>
          <img
            src="https://i.guim.co.uk/img/media/d365ce6e086f3bb3e9591b42ed67f6e363f7335f/201_71_905_543/master/905.jpg?width=1200&height=900&quality=85&auto=format&fit=crop&s=da602f594cd661e6c281213f167ece9b"
            alt="" style={{height: "200px"}}
          />

          <img src={wolverine} alt="" style={{height: "200px"}}/>
          <img
            src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR4SJlWS82ZENHMfH7NUDjkKc9C6SOU6_CjXFSJ4srMZw&s=10"
            alt="" style={{height: "200px"}}
          />
          <img
            src="https://deadline.com/wp-content/uploads/2026/11/james-marsden-cyclops-x-men-avengers-doomsday.jpg"
            alt="" style={{height: "200px"}}
          />
        </div>
      </section>
    </div>
  );
};

export default App;
