let movies = ["IronMan", "SpiderMan", "Thor"];
let movies2 = ["Avengers", "Doom", ["Captain America", "Black Panther"], "Dr. Strange"];

// destructuring the array
let [m1, m2, m3] = movies;
console.log(m1);
console.log(m2);
console.log(m3);

// destructuring the nestead array
let [n1, n2, [N31, N32], n4] = movies2;
console.log(n1);
console.log(n2);
console.log(N31);
console.log(N32);
console.log(n4);

// skipping values in array

let [k1, k2, , k3] = movies2;
console.log(k1);
console.log(k2);
console.log(k3);