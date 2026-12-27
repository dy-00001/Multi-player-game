// Question bank. One line per question: question | right answer | wrong | wrong | wrong
// To add your own, append a line under any topic. The right answer always comes first.
const BANK = {
  science: `
What planet has the shortest day? | Jupiter | Mercury | Mars | Neptune
What gas do plants take in to make food? | Carbon dioxide | Oxygen | Nitrogen | Hydrogen
How many bones does a typical adult human have? | 206 | 186 | 226 | 306
What is the chemical symbol for gold? | Au | Go | Gd | Ag
Which part of the eye controls how much light gets in? | Iris | Retina | Cornea | Lens
What does DNA carry? | Genetic instructions | Oxygen | Electrical signals | Body heat
Which planet is known for its bright, wide rings? | Saturn | Mars | Venus | Mercury
What is the hardest natural substance on Earth's surface? | Diamond | Quartz | Granite | Iron
Sound cannot travel through which of these? | A vacuum | Water | Steel | Wood
What is the largest organ of the human body? | Skin | Liver | Brain | Lungs
Which blood cells help fight infection? | White blood cells | Red blood cells | Platelets | Plasma cells only
What force keeps the Moon in orbit around Earth? | Gravity | Magnetism | Friction | Air pressure
At what Celsius temperature does water boil at sea level? | 100 | 90 | 120 | 212
Which metal is liquid at room temperature? | Mercury | Lead | Tin | Zinc
What is the closest star to Earth? | The Sun | Sirius | Proxima Centauri | Polaris
How many chambers does a human heart have? | 4 | 2 | 3 | 6
What is H2O better known as? | Water | Salt | Hydrogen peroxide | Ozone
Which vitamin does skin make in sunlight? | Vitamin D | Vitamin C | Vitamin A | Vitamin K
What is the most common gas in Earth's atmosphere? | Nitrogen | Oxygen | Carbon dioxide | Argon
Which planet is the hottest in our solar system? | Venus | Mercury | Mars | Jupiter
What does a seismograph record? | Earthquakes | Rainfall | Wind speed | Sunlight
What is the powerhouse of the cell? | Mitochondrion | Nucleus | Ribosome | Membrane
Which scientist developed the theory of general relativity? | Albert Einstein | Isaac Newton | Niels Bohr | Marie Curie
How long does sunlight take to reach Earth? | About 8 minutes | About 8 seconds | About 8 hours | Instantly`,
  world: `
What is the smallest country in the world by area? | Vatican City | Monaco | San Marino | Malta
What is the capital of Australia? | Canberra | Sydney | Melbourne | Perth
Which is the largest ocean? | Pacific | Atlantic | Indian | Arctic
What is the capital of Canada? | Ottawa | Toronto | Vancouver | Montreal
Mount Everest sits on the border of Nepal and which other place? | Tibet, China | India | Bhutan | Pakistan
Which country has the city of Marrakesh? | Morocco | Egypt | Tunisia | Turkey
What is the largest hot desert in the world? | Sahara | Gobi | Kalahari | Mojave
In which city would you find the Christ the Redeemer statue? | Rio de Janeiro | Lisbon | Buenos Aires | Mexico City
What is the capital of Japan? | Tokyo | Kyoto | Osaka | Nagoya
Which country is shaped like a boot? | Italy | Greece | Portugal | Chile
Which river runs through London? | Thames | Seine | Danube | Rhine
What is the capital of Turkey? | Ankara | Istanbul | Izmir | Antalya
Which country has the most natural lakes? | Canada | Finland | Russia | United States
Machu Picchu is in which country? | Peru | Bolivia | Chile | Ecuador
What currency is used in South Korea? | Won | Yen | Yuan | Baht
Which continent has the most countries? | Africa | Asia | Europe | South America
What is the capital of New Zealand? | Wellington | Auckland | Christchurch | Queenstown
Which country is home to the ancient city of Petra? | Jordan | Egypt | Israel | Syria
What is the largest island in the world? | Greenland | Madagascar | Borneo | New Guinea
In which country is Angkor Wat? | Cambodia | Thailand | Vietnam | Laos
Which US state is made up entirely of islands? | Hawaii | Alaska | Florida | Maine
What is the official language of Brazil? | Portuguese | Spanish | French | Italian
Which two continents does Istanbul sit on? | Europe and Asia | Asia and Africa | Europe and Africa | Only Asia
What is the longest mountain range on land? | Andes | Himalayas | Rockies | Alps`,
  screen: `
What kind of fish is Nemo? | Clownfish | Blue tang | Goldfish | Angelfish
In The Lion King, what is Simba's father called? | Mufasa | Scar | Rafiki | Zazu
What school does Harry Potter attend? | Hogwarts | Durmstrang | Beauxbatons | Ilvermorny
Who directed Jurassic Park? | Steven Spielberg | James Cameron | George Lucas | Ridley Scott
In Friends, what is the name of the coffee shop? | Central Perk | The Peach Pit | Monk's Cafe | MacLaren's
What is the name of the toy cowboy in Toy Story? | Woody | Buzz | Jessie | Rex
Which pill does Neo take in The Matrix? | Red | Blue | Green | White
In Breaking Bad, what subject did Walter White teach? | Chemistry | Physics | Biology | Math
What is the fictional African country in Black Panther? | Wakanda | Zamunda | Genovia | Latveria
Which film features a DeLorean time machine? | Back to the Future | Terminator | Blade Runner | Tron
Who played Jack in Titanic? | Leonardo DiCaprio | Brad Pitt | Matt Damon | Johnny Depp
What does Shrek live in at the start of the film? | A swamp | A castle | A cave | A forest hut
In Stranger Things, what is the parallel world called? | The Upside Down | The Other Side | The Void | The Dark Place
What color is Marge Simpson's hair? | Blue | Purple | Green | Red
Which film won the Best Picture Oscar as the first not in English? | Parasite | Roma | Amelie | Life Is Beautiful
What is the name of the ice queen in Frozen? | Elsa | Anna | Olaf | Merida
Which detective lives at 221B Baker Street? | Sherlock Holmes | Hercule Poirot | Miss Marple | Inspector Morse
In The Office (US), what does Dunder Mifflin sell? | Paper | Printers | Furniture | Insurance
What animal is Kung Fu Panda's Master Shifu? | Red panda | Raccoon | Fox | Monkey
What is the name of Batman's butler? | Alfred | Jarvis | Jeeves | Hudson
In Squid Game, what shape is NOT on the guards' masks? | Star | Circle | Triangle | Square
Which studio made Spirited Away? | Studio Ghibli | Pixar | Toei | Madhouse
What is the highest grade of wizard exam taken at Hogwarts? | N.E.W.T. | O.W.L. | S.P.E.W. | G.C.S.E.
What is SpongeBob's job? | Fry cook | Lifeguard | Teacher | Boat driver`,
  music: `
How many keys are on a standard piano? | 88 | 76 | 96 | 100
Which band released Bohemian Rhapsody? | Queen | The Beatles | Led Zeppelin | Pink Floyd
Who is known as the King of Pop? | Michael Jackson | Elvis Presley | Prince | Stevie Wonder
How many strings does a standard violin have? | 4 | 5 | 6 | 8
Which singer released the album 1989? | Taylor Swift | Adele | Lorde | Katy Perry
Which instrument did Jimi Hendrix play? | Guitar | Drums | Piano | Saxophone
What nationality is the group ABBA? | Swedish | Danish | Norwegian | Finnish
Which composer kept writing music after losing his hearing? | Beethoven | Mozart | Bach | Chopin
BTS is a group from which country? | South Korea | Japan | Thailand | China
Which singer's real name is Stefani Germanotta? | Lady Gaga | Sia | Pink | Kesha
Who sang Rolling in the Deep? | Adele | Beyonce | Amy Winehouse | Duffy
Which Beatle was the drummer? | Ringo Starr | George Harrison | John Lennon | Paul McCartney
Reggae music comes from which country? | Jamaica | Cuba | Brazil | Trinidad and Tobago
What does the musical term "piano" mean? | Softly | Quickly | Loudly | Slowly
Who released the album Lemonade? | Beyonce | Rihanna | Alicia Keys | Mary J. Blige
Which instrument has pedals, strings and is plucked upright in orchestras? | Harp | Cello | Lute | Harpsichord
Freddie Mercury was born on which island? | Zanzibar | Malta | Cyprus | Jamaica
Despacito is mostly sung in which language? | Spanish | Portuguese | Italian | English`,
  food: `
What is the main ingredient in guacamole? | Avocado | Peas | Cucumber | Lime
Which nut is used to make marzipan? | Almond | Walnut | Cashew | Hazelnut
Sushi comes from which country? | Japan | China | Korea | Thailand
What gives turmeric curry its yellow color? | Curcumin | Saffron | Mustard | Paprika
Which country invented the croissant's ancestor, the kipferl? | Austria | France | Italy | Belgium
What is tofu made from? | Soybeans | Rice | Chickpeas | Milk
Which spice is the most expensive by weight? | Saffron | Vanilla | Cardamom | Cinnamon
Hummus is made mainly from which ingredient? | Chickpeas | Lentils | White beans | Peas
Which fruit has its seeds on the outside? | Strawberry | Raspberry | Blueberry | Kiwi
What pasta name means "little worms" in Italian? | Vermicelli | Linguine | Penne | Farfalle
Paneer is a type of what? | Cheese | Bread | Lentil | Yogurt drink
Which country does feta cheese come from? | Greece | Italy | France | Spain
What is the main alcohol in a mojito? | Rum | Vodka | Gin | Tequila
A date grows on what kind of plant? | Palm tree | Vine | Bush | Cactus
Kimchi is most often made from which vegetable? | Cabbage | Carrot | Spinach | Potato
Which fruit is dried to make a raisin? | Grape | Plum | Apricot | Fig
What makes bread rise? | Yeast | Salt | Sugar | Butter
The dish biryani is built around what? | Rice | Noodles | Potatoes | Flatbread
What is the most widely drunk beverage after water? | Tea | Coffee | Beer | Orange juice`,
  sport: `
How many players does a soccer team have on the pitch? | 11 | 10 | 9 | 12
How often are the Summer Olympics held? | Every 4 years | Every 2 years | Every 3 years | Every 5 years
In tennis, what does "love" mean? | Zero | One | Deuce | Match point
How many balls are in an over in cricket? | 6 | 5 | 8 | 4
What sport is played at Wimbledon? | Tennis | Golf | Cricket | Rugby
How many points is a touchdown worth before the extra point? | 6 | 7 | 5 | 3
Which country has won the most men's FIFA World Cups? | Brazil | Germany | Italy | Argentina
How long is a marathon? | 42.195 km | 40 km | 45 km | 38.5 km
What color belt usually means a judo beginner? | White | Yellow | Black | Brown
Usain Bolt comes from which country? | Jamaica | Bahamas | United States | Kenya
How many pins do you try to knock down in ten-pin bowling? | 10 | 9 | 12 | 8
In golf, what is one stroke under par called? | Birdie | Eagle | Bogey | Albatross
What is the top score with a single dart? | 60 | 50 | 100 | 180
Which sport uses the terms "slam dunk" and "free throw"? | Basketball | Volleyball | Handball | Netball
How many rings are on the Olympic flag? | 5 | 4 | 6 | 7
What sport did Muhammad Ali compete in? | Boxing | Wrestling | Judo | Basketball
The Tour de France leader wears which color jersey? | Yellow | Green | Red | White
How many players from one team are on a basketball court? | 5 | 6 | 7 | 4
Which piece is the only one that can jump over others in chess? | Knight | Bishop | Rook | Queen
What is the highest possible break in snooker without a free ball? | 147 | 155 | 100 | 180`,
  nature: `
What is the fastest land animal? | Cheetah | Lion | Pronghorn | Greyhound
How many hearts does an octopus have? | 3 | 1 | 2 | 8
What is a group of lions called? | Pride | Pack | Herd | Colony
Which mammal can truly fly? | Bat | Flying squirrel | Sugar glider | Colugo
What is the largest animal ever known to have lived? | Blue whale | Megalodon | Tyrannosaurus rex | African elephant
How many legs does a spider have? | 8 | 6 | 10 | 12
What do you call a baby kangaroo? | Joey | Cub | Kit | Pup
Which bird is the largest alive? | Ostrich | Emu | Albatross | Condor
What do pandas mostly eat? | Bamboo | Fish | Berries | Eucalyptus
Koalas mainly eat leaves from which tree? | Eucalyptus | Bamboo | Oak | Acacia
Which animal has black skin under white-looking fur? | Polar bear | Arctic fox | Snow leopard | Sheep
What is a female fox called? | Vixen | Doe | Sow | Hen
What do bees collect to make honey? | Nectar | Pollen only | Sap | Dew
Which sea creature has no brain, heart or bones? | Jellyfish | Squid | Seahorse | Crab
What is the tallest animal? | Giraffe | Elephant | Moose | Ostrich
Which seahorse parent carries the babies? | The father | The mother | Both | Neither
What is a tadpole a baby version of? | Frog | Fish | Newt only | Turtle
Which big cat is best known for its spots called rosettes and its strong bite? | Jaguar | Cheetah | Tiger | Puma
What color is a flamingo born? | Grey | Pink | White | Orange
Where do wild penguins NOT live? | The Arctic | Antarctica | South Africa | The Galapagos`,
  history: `
Who was the first person to walk on the Moon? | Neil Armstrong | Buzz Aldrin | Yuri Gagarin | Michael Collins
In what year did the Berlin Wall fall? | 1989 | 1991 | 1985 | 1979
Which ship sank after hitting an iceberg in 1912? | Titanic | Lusitania | Britannic | Bismarck
Who painted the Mona Lisa? | Leonardo da Vinci | Michelangelo | Raphael | Botticelli
Which ancient people built Machu Picchu? | The Inca | The Maya | The Aztec | The Olmec
What did the Wright brothers fly in 1903? | A powered airplane | A hot-air balloon | A helicopter | A glider only
Which country gave the Statue of Liberty to the United States? | France | Britain | Spain | Italy
Who was the first woman to win a Nobel Prize? | Marie Curie | Rosalind Franklin | Ada Lovelace | Mother Teresa
The Great Fire of London happened in which year? | 1666 | 1566 | 1766 | 1066
Which wall did Roman soldiers build across northern England? | Hadrian's Wall | Offa's Dyke | The Great Wall | The Atlantic Wall
Nelson Mandela became president of which country? | South Africa | Kenya | Ghana | Nigeria
Who built the Taj Mahal? | Shah Jahan | Akbar | Ashoka | Aurangzeb
World War II ended in which year? | 1945 | 1939 | 1918 | 1950
Which civilization wrote in hieroglyphs on papyrus? | Ancient Egypt | Ancient Rome | The Vikings | Ancient China
Who invented the World Wide Web? | Tim Berners-Lee | Bill Gates | Steve Jobs | Alan Turing
Which volcano buried Pompeii? | Vesuvius | Etna | Krakatoa | Stromboli
What was the name of the first satellite in orbit? | Sputnik 1 | Apollo 1 | Explorer 1 | Vostok 1
Which queen of Egypt was linked with Julius Caesar and Mark Antony? | Cleopatra | Nefertiti | Hatshepsut | Boudica
In which country did the Olympic Games begin? | Greece | Italy | Egypt | France
Which movable-type printer changed Europe in the 1400s? | Johannes Gutenberg | Isaac Newton | Galileo Galilei | Martin Luther`,
  odd: `
A group of flamingos is called a what? | Flamboyance | Fandango | Flurry | Carnival
What is the dot over a lowercase i called? | Tittle | Jot dot | Speck | Umlaut
Which fruit is, botanically, a berry? | Banana | Strawberry | Raspberry | Cherry
What shape is wombat poop? | Cubes | Spirals | Perfect spheres | Triangles
What is Scotland's national animal? | Unicorn | Red deer | Highland cow | Golden eagle
Which letter does not appear in any US state name? | Q | Z | X | J
What is a fear of long words jokingly called? | Hippopotomonstrosesquippedaliophobia | Verbophobia maxima | Lexicopanic | Longophobia
What color were carrots commonly before orange ones took over? | Purple | Blue | Pink | Black
How many compartments does a cow's stomach have? | 4 | 1 | 2 | 8
What is the sum of the opposite sides of a standard die? | 7 | 6 | 8 | 9
What do you call a group of crows? | Murder | Mystery | Mob | Mischief
Which planet spins on its side? | Uranus | Saturn | Mars | Venus
What is the most pieces you can get from a round cake with 3 straight cuts? | 8 | 6 | 7 | 9
What animal's fingerprints are easily confused with humans'? | Koala | Raccoon | Otter | Sloth
The unicorn-like "horn" of a narwhal is really a what? | Tooth | Bone | Fin | Hair
Which everyday object was first sold as a wallpaper before becoming packaging? | Bubble wrap | Cardboard | Foil | Sticky tape
Which country's flag is not a rectangle or square? | Nepal | Switzerland | Bhutan | Qatar
What is the plastic tip of a shoelace called? | Aglet | Ferrule | Grommet | Toggle`,
};

export default Object.entries(BANK).flatMap(([c, text]) => text.trim().split('\n').map((line) => {
  const [q, ...a] = line.split('|').map((x) => x.trim());
  return { c, q, a };
}));
