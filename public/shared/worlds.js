// Boards that both the server and the drawings need.

// ---------- The Missing Ruby ----------
export const SUSPECTS = ['Captain Marlow', 'Dame Olive', 'Doctor Quill', 'Lady Rosa', 'Chef Basil', 'Miss Indigo'];
export const TOOLS = ['Skeleton key', 'Rope ladder', 'False beard', 'Trick umbrella', 'Trained parrot', 'Sleeping tea'];
export const ROOMS = ['Attic', 'Observatory', 'Greenhouse', 'Gallery', 'Ballroom', 'Pantry', 'Cellar', 'Stables', 'Boathouse'];
// Cards are numbers: 0-5 suspects, 6-11 tools, 12-20 rooms.
export const CLUES = [...SUSPECTS, ...TOOLS, ...ROOMS];
// Rooms form a 3 x 3 house. Step next door, or take a secret tunnel between opposite corners.
export const DOORS = ROOMS.map((_, i) => ROOMS.map((__, j) => j).filter((j) => Math.abs((i % 3) - (j % 3)) + Math.abs(Math.floor(i / 3) - Math.floor(j / 3)) === 1 || (i !== 4 && i % 2 === 0 && i + j === 8 && i !== j)));

// ---------- Boom Town: 28 squares round the edge ----------
const lot = (name, set, price) => ({ k: 'lot', name, set, price, rent: [0.1, 0.4, 1, 1.9, 2.6, 3.4].map((m) => Math.round((price * m) / 5) * 5), build: Math.round((price * 0.5) / 10) * 10 });
const tram = (name) => ({ k: 'tram', name, set: 't', price: 200 });
const luck = { k: 'luck', name: 'Lucky dip' };
export const TOWN = [
  { k: 'go', name: 'Payday' }, lot('Noodle Bar', 0, 60), lot('Bike Shed', 0, 70), luck, tram('North Tram'), lot('Corner Shop', 1, 100), lot('Laundromat', 1, 120),
  { k: 'jail', name: 'Detention' }, lot('Book Nook', 2, 140), lot('Record Store', 2, 160), luck, tram('East Tram'), lot('Bakery', 3, 180), lot('Flower Market', 3, 200),
  { k: 'park', name: 'Picnic' }, lot('Cinema', 4, 220), lot('Arcade', 4, 240), luck, tram('South Tram'), lot('Gym', 5, 260), lot('Aquarium', 5, 280),
  { k: 'bust', name: 'Caught!' }, lot('Museum', 6, 300), lot('Opera House', 6, 320), luck, tram('West Tram'), lot('Sky Hotel', 7, 350), lot('Star Tower', 7, 400)];
export const SETS = ['#8a5230', '#39a9db', '#d9467a', '#e87a1d', '#cf2f1a', '#d9a400', '#1b8a4b', '#3d3aa8'];

// ---------- Rail Rush ----------
export const CITIES = [['Icebay', 18, 8], ['Northcap', 52, 6], ['Pinewick', 84, 12], ['Grayport', 9, 30], ['Foxford', 36, 24], ['Milltown', 64, 27], ['Elmsby', 91, 34], ['Larkhill', 24, 45], ['Kingsrow', 50, 44], ['Stonegate', 76, 48], ['Saltmere', 9, 62], ['Riverton', 36, 63], ['Bellwood', 62, 64], ['Amberly', 91, 64], ['Copperhill', 21, 81], ['Windmoor', 47, 83], ['Sunfield', 77, 82], ['Palmcove', 11, 104], ['Dunesend', 40, 106], ['Lastlight', 72, 108]];
export const ROUTES = '0-1 3r,1-2 3g,0-3 2x,0-4 2b,1-4 2y,1-5 2x,2-5 2p,2-6 2r,3-4 3g,3-7 2y,4-7 2p,4-8 2o,5-8 2b,5-9 2g,6-9 2x,5-6 3y,7-8 3r,8-9 3o,3-10 3b,7-10 2x,7-11 2o,8-11 2x,8-12 2p,9-12 2r,9-13 2b,6-13 3o,11-12 3g,10-14 2p,11-14 2y,11-15 2b,12-15 2y,12-16 2o,13-16 3g,12-13 3x,14-15 3o,15-16 3r,10-17 4r,14-17 2g,14-18 3b,15-18 2x,15-19 3p,16-19 3y,17-18 3x,18-19 3g'
  .split(',').map((x) => { const [, a, b, n, c] = x.match(/(\d+)-(\d+) (\d)(\w)/); return { a: +a, b: +b, n: +n, c }; });
export const TRACK = { 1: 1, 2: 2, 3: 4, 4: 7 };
