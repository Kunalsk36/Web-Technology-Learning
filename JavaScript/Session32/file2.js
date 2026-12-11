export let place = "Rtn";
export let Name = "Kunal";
export let arr = ["Java", "JavaScript", "Python"];

console.log("Hello from file2.js"); // get's executed when file2.js is imported in file.js 
// it's get executed first before file.js because file2.js is imported in file.js and file2.js is executed first before file.js

console.table(arr); // table format of array