//@EliasHasle

// Depends on Ship and the other core classes.

/*
Handy function for loading a ship design from file.

Typical usage:
var myShip;
var filePath = "ships/myShip.json";
Vessel.loadShip(filePath, function(ship) {
  myShip = ship;
  doSomething();
});

*/

import { Ship } from "../ship/Ship.js";

export async function loadShip(url, callback) {
  const response = await fetch(url);
  const specification = await response.json();
  const ship = new Ship(specification);
  callback(ship);
}

export function loadXMLHttpRequest(url, callback, asyncMethod = true) {
  let request = new XMLHttpRequest();
  request.open("GET", url, asyncMethod);
  request.addEventListener("load", function(event) {
    if (request.status === 200) {
      let response = event.target.response;
      var specification = JSON.parse(response);
      callback(specification);
    } else {
      console.error("Error loading data from: " + url);
    }
  });
  request.send(null);
}