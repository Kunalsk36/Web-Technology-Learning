// Destructuring:
/**
 * Extracting or unpacking array and object values and store it into separate variable.
 */

let movies = ["IronMan", "SpiderMan", "Thor"];
let movies2 = ["Avengers", "Doom", ["Captain America", "Black Panther"], "Dr. Strange"];

// destructuring the array
let [m1, m2, m3] = movies;
console.log(m1);
console.log(m2);
console.log(m3);
// console.log(m4); // script.js:9 Uncaught ReferenceError: m4 is not defined
    // at script.js:9:13

// destructuring the nestead array
let [n1, n2, [N31, N32], n4, n5] = movies2;
console.log(n1);
console.log(n2);
console.log(N31);
console.log(N32);
console.log(n4);
console.log(n5); // undefined

// skipping values in array

let [k1, k2, , k3] = movies2;
console.log(k1);
console.log(k2);
console.log(k3);

// Object destructuring
let movie = {
    mname : "3 idiots",
    actor : "Amir Khan",
    actress: "Bebo",
    date : 2005
}

let movie2 = {
    mname : "Jab we Met",
    actor : "Shahid",
    actress : "Bebo",
    date : 2012
}

// direct object destructuring
const {mname, actor, actress, date} = movie;
console.log(mname);
console.log(actor);
console.log(actress);
console.log(date);
// console.log(relese); // script.js:54 Uncaught ReferenceError: relese is not defined

// assigning another variable to existing key
const {mname : fname, actress : heroine} = movie2;
console.log(fname);
console.log(heroine);

// Destructuring String
let film = "Hulk"; 
let [a, b, c] = film;
console.log(a, b, c);

// Storing default values
let nums = [10, 20, 30];
let [first, second, third, fourth = 40] = nums;

console.log(first);
console.log(fourth);

// swapping values
let x1 = 'kunal';
let x2 = 'kavathekar';
console.log(x1);
console.log(x2);
[x2, x1] = [x1, x2];
console.log(x1);
console.log(x2);

// Rest operator
// It is also known as Spread Operator
// denoted by 3 dots (...)
let boys = ["kunal", "nikhil", "salman", "rohit", "shashank"];
console.log(boys);
const [b1, b2, b3, ...restBoys] = boys;
console.log(b1);
console.log(b3);
console.log(restBoys)