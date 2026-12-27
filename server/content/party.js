const lines = (s) => s.trim().split('\n').map((l) => l.trim());

export const WYR = lines(`
Never have to sleep | Never have to eat
Always be 10 minutes late | Always be 20 minutes early
Be able to fly | Be able to turn invisible
Live by the beach | Live in the mountains
Give up music for a year | Give up movies and shows for a year
Know every language | Talk to animals
Travel to the past | Travel to the future
Have a personal chef | Have a personal driver
Sing everything you say | Dance everywhere you go
Always be too hot | Always be too cold
Have no phone for a month | Have no hot showers for a month
Be famous | Be the best friend of someone famous
Eat only pizza for a year | Never eat pizza again
Have a rewind button for life | Have a pause button for life
Fight one horse-sized duck | Fight 100 duck-sized horses
Always say what you're thinking | Never speak again
Be the funniest person in the room | Be the smartest person in the room
Lose all your photos | Lose all your contacts
Have free flights forever | Have free food forever
Read minds | See one day into the future
Wear a clown nose for a week | Wear a cape for a year
Live without coffee or tea | Live without dessert
Be stuck on a broken ski lift | Be stuck in a broken elevator
Have hands for feet | Have feet for hands
Win the lottery now | Live twice as long
Never sit in traffic again | Never catch a cold again
Have your search history made public | Have your messages read aloud
Go camping | Stay in a fancy hotel
Always have a song stuck in your head | Always have an itch you can't reach
Be able to teleport | Be able to stop time
Only whisper | Only shout
Have a pet dragon | Have a pet unicorn
Eat a spoon of hot sauce | Eat a spoon of wasabi
Give up cheese | Give up chocolate
Meet your great-grandparents | Meet your great-grandchildren
Explore deep space | Explore the deep ocean
Do your own taxes for 100 people | Wash the dishes from a 100-person wedding
Have a constantly squeaky shoe | Have a constantly crooked picture frame
Host the party | Be the guest
Be in a musical | Be in an action movie
Have super strength | Have super speed
Forget everyone's name | Have everyone forget yours
Wake up as a cat | Wake up as a dog
Have one real best friend | Have fifty pretty good friends
Always lose at board games | Always lose at sports
Live in a treehouse | Live on a houseboat
Have a three-day weekend forever | Have two extra months of vacation once a year
Text only in emoji | Text only in full formal letters
Laugh at the wrong moment | Cry at the wrong moment
Get a surprise party | Get a surprise trip
Have a perfect singing voice | Have perfect dance moves
Win an Oscar | Win an Olympic gold
Cook every meal | Clean up after every meal
Restart your favorite show with no memory of it | Know how every show ends
Have a face that shows every feeling | Have a face that shows none
Sleep in a haunted house | Spend a night in the jungle
Be the oldest sibling | Be the youngest sibling
Work four long days | Work five short days
Have your mom pick your outfits | Have your boss pick your music
Find true love | Find a suitcase with a million dollars
Eat breakfast for every meal | Eat dinner for every meal
Swim with sharks | Hold a tarantula
Only use a spoon | Only use a fork
Have wheels instead of legs | Have wings instead of arms
Know how you'll be remembered | Know what everyone thinks of you now
Speak in rhymes for a day | Walk backwards for a day
Have an honest mirror that talks | Have a judgmental fridge that talks
Always win arguments | Always find parking
Be a famous inventor | Be a famous explorer
Skip every line | Get a green light every time
`).map((l) => l.split('|').map((x) => x.trim()));

export const LIKELY = lines(`
laugh at a completely serious moment
survive a zombie apocalypse
become accidentally famous online
forget their own birthday
text back three days later
cry during an animated movie
show up in the wrong outfit
talk their way out of a ticket
get lost with the map open
adopt ten pets
win a cooking show
burn cereal
start a cult, by accident
fall asleep at a party
befriend a stranger in a line
spend a whole paycheck in one day
become president
sing karaoke first, and longest
trip over nothing
sleep through five alarms
break the board game while winning
argue with a voice assistant
move to another country on a whim
write a bestselling novel
get on a reality show
win it, too
eat the last slice without asking
know every lyric to every song
say "I'm five minutes away" from bed
own a private island
get stuck in a public bathroom
wave back at someone who wasn't waving
be secretly a spy
plan the entire vacation in a spreadsheet
lose their phone while talking on it
become best friends with your parents
cheat at a board game tonight
have the messiest car
run a marathon without training
scream at a harmless bug
say "you too" when a waiter says enjoy your meal
invent something ridiculous and get rich
get a tattoo they regret
be on time to their own wedding
be late to their own wedding
remember this night in ten years
give the best advice and ignore it themselves
have 47 tabs open right now
start dancing with no music on
stay calm in an emergency
panic in a non-emergency
quote a movie in a job interview
buy something because of an ad
make friends with the villain
order for the whole table
take 200 photos of the same sunset
get scammed by a pigeon
turn a hobby into a job
disappear and come back with a farm
win a staring contest
be mistaken for a celebrity
go back inside to check the stove
give a speech that makes everyone cry
have a secret talent nobody here knows
`);

// q: use ___ for the blank. a: the truth. d: decoys used when the group is small.
export const BLUFF = [
  { q: 'Wombats are the only known animals whose poop is shaped like ___.', a: 'cubes', alt: ['cube', 'dice', 'squares'], d: ['stars', 'tiny pancakes', 'corkscrews'] },
  { q: 'Scotland\u2019s national animal is the ___.', a: 'unicorn', alt: ['unicorns'], d: ['otter', 'wildcat', 'black sheep'] },
  { q: 'Bubble wrap was first invented to be sold as ___.', a: 'wallpaper', alt: ['wall paper'], d: ['a bath mat', 'pool insulation', 'a toy'] },
  { q: 'A group of flamingos is called a ___.', a: 'flamboyance', d: ['blush', 'cocktail', 'parade'] },
  { q: 'In the 1830s, ketchup was sold in the US as ___.', a: 'medicine', alt: ['a medicine', 'pills'], d: ['wood stain', 'hair dye', 'soap'] },
  { q: 'The "horn" of a narwhal is actually a ___.', a: 'tooth', alt: ['tusk', 'teeth'], d: ['rib', 'whisker', 'fused fin'] },
  { q: 'The dot above a lowercase "i" is called a ___.', a: 'tittle', d: ['pip', 'nib', 'dottle'] },
  { q: 'The inventor of the Pringles can, Fredric Baur, had some of his ashes buried in ___.', a: 'a Pringles can', alt: ['pringles can', 'a pringle can', 'pringles'], d: ['a potato field', 'a golf bag', 'space'] },
  { q: 'Australia once fought a "war" against ___, and largely lost.', a: 'emus', alt: ['emu'], d: ['kangaroos', 'rabbits', 'cane toads'] },
  { q: 'Napoleon was once said to have been swarmed by ___ at a hunting party.', a: 'rabbits', alt: ['bunnies', 'rabbit'], d: ['geese', 'bees', 'piglets'] },
  { q: 'In Switzerland, it is illegal to own just one ___.', a: 'guinea pig', alt: ['guinea pigs'], d: ['cowbell', 'ski', 'goldfish bowl'] },
  { q: 'Oxford University is older than the ___ Empire.', a: 'Aztec', alt: ['aztecs'], d: ['Roman', 'Persian', 'Viking'] },
  { q: 'Cleopatra lived closer in time to the Moon landing than to the building of the ___.', a: 'Great Pyramid', alt: ['pyramids', 'pyramid', 'great pyramid of giza', 'pyramids of giza'], d: ['Colosseum', 'Taj Mahal', 'Parthenon'] },
  { q: 'The plastic or metal tip on a shoelace is called an ___.', a: 'aglet', d: ['ogle', 'eyelock', 'endrel'] },
  { q: 'Sea otters hold ___ while they sleep.', a: 'hands', alt: ['paws', 'each others hands', 'each others paws'], d: ['pebbles', 'their breath', 'their own feet'] },
  { q: 'A bolt of lightning is about five times hotter than ___.', a: 'the surface of the Sun', alt: ['the sun', 'suns surface', 'sun', 'surface of the sun'], d: ['molten gold', 'a pizza oven', 'the Earth\u2019s core'] },
  { q: 'An early vending machine described by Hero of Alexandria dispensed ___.', a: 'holy water', d: ['olive oil', 'wine', 'dried figs'] },
  { q: 'Octopuses have three ___.', a: 'hearts', alt: ['heart'], d: ['stomachs', 'beaks', 'tongues'] },
  { q: 'The first item sold on the site that became eBay was a broken ___.', a: 'laser pointer', d: ['toaster', 'typewriter', 'Rolex'] },
  { q: 'The shortest war on record, between Britain and Zanzibar in 1896, lasted under ___.', a: 'an hour', alt: ['one hour', '1 hour', 'hour', '45 minutes'], d: ['a day', 'five minutes', 'a week'] },
  { q: 'Butterflies taste with their ___.', a: 'feet', alt: ['legs', 'foot'], d: ['wings', 'eyes', 'antennae only'] },
  { q: 'The Eiffel Tower grows by up to about 15 centimeters in ___.', a: 'summer', alt: ['the summer', 'heat', 'the heat', 'hot weather'], d: ['the rain', 'a full moon', 'winter'] },
  { q: 'Before erasers were common, people rubbed out pencil marks with ___.', a: 'bread', alt: ['breadcrumbs', 'bread crumbs'], d: ['cork', 'cheese rind', 'wool socks'] },
  { q: 'A person who collects teddy bears is called an ___.', a: 'arctophile', d: ['ursinist', 'arcthologist', 'ambearsador'] },
  { q: 'The Olympics once gave out medals for ___, from 1912 to 1948.', a: 'art', alt: ['arts', 'painting', 'the arts'], d: ['cooking', 'gardening', 'chess'] },
  { q: 'The tiny village of Hell in Norway does this most winters: ___.', a: 'freezes over', alt: ['freeze', 'it freezes over', 'freeze over', 'freezes'], d: ['closes to tourists', 'elects a goat', 'loses its sign'] },
  { q: 'The smell of rain on dry ground is called ___.', a: 'petrichor', d: ['humusade', 'pluvessence', 'ozoma'] },
  { q: 'Cats cannot taste ___.', a: 'sweetness', alt: ['sweet', 'sugar', 'sweet things', 'sweets'], d: ['salt', 'fish', 'cold food'] },
  { q: 'Nintendo started out in 1889 making ___.', a: 'playing cards', alt: ['cards'], d: ['umbrellas', 'pachinko balls', 'soy sauce'] },
  { q: 'The original London Bridge from the 1830s was sold and rebuilt in ___.', a: 'Arizona', alt: ['lake havasu', 'lake havasu city'], d: ['Dubai', 'Texas', 'Tasmania'] },
  { q: 'Play-Doh was first made as a ___ cleaner.', a: 'wallpaper', alt: ['wall paper', 'wall'], d: ['carpet', 'denture', 'piano key'] },
  { q: 'The US state with the only one-syllable name is ___.', a: 'Maine', d: ['Guam', 'Utah', 'Ohio'] },
  { q: 'Honey found in ancient tombs is often said to be still ___.', a: 'edible', alt: ['good', 'good to eat'], d: ['warm', 'liquid gold in color', 'radioactive'] },
  { q: 'In 2006, someone tried to sell ___ on eBay, with a starting bid of one cent.', a: 'New Zealand', d: ['the Moon', 'their shadow', 'Pluto'] },
  { q: 'Male seahorses do something unusual for fathers: they ___.', a: 'give birth', alt: ['get pregnant', 'carry the babies', 'are pregnant', 'become pregnant'], d: ['sing to the eggs', 'build nests of sand', 'change sex yearly'] },
  { q: 'The world\u2019s oldest known "Your mom" style joke was found on a tablet from ___.', a: 'Babylon', alt: ['babylonia', 'ancient babylon', 'iraq', 'mesopotamia'], d: ['Pompeii', 'Sparta', 'Easter Island'] },
  { q: 'A cloud can weigh more than a million ___.', a: 'pounds', alt: ['lbs', 'pound'], d: ['elephants', 'cruise ships', 'bathtubs of milk'] },
  { q: 'Hippos make a natural red-orange fluid that works as ___.', a: 'sunscreen', alt: ['sun screen', 'sun cream', 'suncream', 'sunblock'], d: ['glue', 'perfume', 'war paint'] },
  { q: 'The word "robot" comes from a Czech word meaning ___.', a: 'forced labor', alt: ['labor', 'forced labour', 'labour', 'work', 'slave', 'slavery', 'worker'], d: ['tin man', 'copy', 'obedient child'] },
];

// Undercover: two close words. Most people get one, the odd one out gets the other.
export const PAIRS = lines(`
Coffee | Tea
Pizza | Burger
Beach | Swimming pool
Guitar | Violin
Cat | Tiger
Airplane | Helicopter
Vampire | Zombie
Cinema | Theater
Snow | Ice
Butter | Cheese
Moon | Sun
Wedding | Birthday
Laptop | Tablet
Pillow | Blanket
Lion | Wolf
Taxi | Bus
Lemon | Orange
Doctor | Nurse
Subway | Train
Ketchup | Mustard
Shark | Dolphin
Pencil | Pen
Mountain | Volcano
Apartment | House
Perfume | Soap
Superman | Batman
Chocolate | Caramel
Umbrella | Raincoat
Football | Rugby
Ocean | Lake
Dentist | Barber
Candle | Lamp
Rose | Tulip
Camping | Picnic
Scarf | Tie
Watch | Clock
Noodles | Spaghetti
Magician | Clown
Library | Bookstore
Milkshake | Ice cream
Dog | Fox
Castle | Palace
Jeans | Shorts
Chess | Checkers
Bee | Wasp
Email | Letter
Selfie | Portrait
Yoga | Ballet
Elevator | Escalator
Pancake | Waffle
Mirror | Window
Teacher | Coach
Bicycle | Motorcycle
Popcorn | Chips
Island | Desert
Boots | Sneakers
Karaoke | Concert
Passport | Driver's license
Sauna | Shower
Fireworks | Campfire
`).map((l) => l.split('|').map((x) => x.trim()));
