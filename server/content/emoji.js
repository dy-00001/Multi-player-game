// emoji | kind | answer | other accepted answers...
export default `
🦁👑 | Movie | The Lion King
🧊🚢💔 | Movie | Titanic
🕷️👨 | Movie | Spider-Man | spiderman
👻🔫 | Movie | Ghostbusters
🦇👨🌃 | Movie | Batman | the dark knight
🧙‍♂️💍🌋 | Movie | The Lord of the Rings | lotr
🐠🔍 | Movie | Finding Nemo
🏠🎈👴 | Movie | Up
🦖🏝️🚙 | Movie | Jurassic Park | jurassic world
👽📞🏠 | Movie | E.T. | et the extra terrestrial
🤠🚀🧸 | Movie | Toy Story
🐼🥋 | Movie | Kung Fu Panda
🐀👨‍🍳🇫🇷 | Movie | Ratatouille
❄️👸⛄ | Movie | Frozen
🧞‍♂️🪔🐒 | Movie | Aladdin
🦈🏖️😱 | Movie | Jaws
🍫🏭🎩 | Movie | Charlie and the Chocolate Factory | willy wonka | wonka
⭐⚔️🌌 | Movie | Star Wars
👠🕛🎃 | Movie | Cinderella
🐝🎬 | Movie | Bee Movie
🌹👹📚 | Movie | Beauty and the Beast
🚗⚡🏁 | Movie | Cars
🧜‍♀️🌊🦀 | Movie | The Little Mermaid
👦🏠🎄🪤 | Movie | Home Alone
🎹🌃💃🌟 | Movie | La La Land
🐉🎓 | Movie | How to Train Your Dragon
🥊🏃‍♂️🥩🪜 | Movie | Rocky
😈👗👠📓 | Movie | The Devil Wears Prada
🧑‍🚀🌽🕳️⏳ | Movie | Interstellar
🔴🔵💊😎 | Movie | The Matrix | matrix
🦍🏙️✈️ | Movie | King Kong
🐧🎶🧊 | Movie | Happy Feet
☠️🏴‍☠️🌊 | Movie | Pirates of the Caribbean
👩‍🎤🎤🌾🇬🇷 | Movie | Mamma Mia
🌧️🐱🐶 | Saying | Raining cats and dogs | its raining cats and dogs
🍰🚶 | Saying | Piece of cake | a cake walk | cakewalk
🐘🚪🛋️ | Saying | Elephant in the room | the elephant in the room
🧊💥 | Saying | Break the ice | ice breaker | icebreaker
⏰💸 | Saying | Time is money
🐦🐦🪨 | Saying | Two birds with one stone | kill two birds with one stone
🔥🔥🆚🔥 | Saying | Fight fire with fire
🍎👁️ | Saying | Apple of my eye | the apple of my eye
🥚🥚🧺☝️ | Saying | Don't put all your eggs in one basket | all your eggs in one basket | all eggs in one basket
🐱👜🚪 | Saying | Let the cat out of the bag | cat out of the bag
🌙🔵☝️ | Saying | Once in a blue moon | blue moon
🙈❤️ | Saying | Love is blind
🐴🦷🎁 | Saying | Don't look a gift horse in the mouth | gift horse
🐛🐦🌅 | Saying | The early bird catches the worm | early bird gets the worm | early bird
💡🧠⚡ | Saying | Brainstorm | bright idea
🐺🐑👕 | Saying | Wolf in sheep's clothing | a wolf in sheeps clothing
🧂🤕 | Saying | Rub salt in the wound | salt in the wound
🦋🦋🤰 | Saying | Butterflies in my stomach | butterflies in your stomach | butterflies in stomach
🪙🗣️🤐🥇 | Saying | Silence is golden
🐟🚰😮 | Saying | Fish out of water | a fish out of water
🌶️🌶️🔥🍗 | Food | Hot wings | spicy chicken | buffalo wings
🍓🍰 | Food | Strawberry shortcake | strawberry cake
🥜🧈🍇🍞 | Food | Peanut butter and jelly | pbj | peanut butter jelly sandwich
🐟🍟 | Food | Fish and chips
🍌✂️🍨 | Food | Banana split
🧀🍔 | Food | Cheeseburger
🍝🥩🔴 | Food | Spaghetti and meatballs | spaghetti bolognese | spaghetti
🌽🐶 | Food | Corn dog
🥔🥣 | Food | Mashed potatoes | potato soup
🧄🍞 | Food | Garlic bread
🍎🥧 | Food | Apple pie
🧋⚫⚪ | Food | Bubble tea | boba | boba tea
🐻🐾 | Thing | Bear paw | paw print
☀️🌻 | Thing | Sunflower
🌧️🏹 | Thing | Rainbow
🔥🚒👨 | Thing | Firefighter | fireman
⭐🐟 | Thing | Starfish
🐎👟 | Thing | Horseshoe
👂💍 | Thing | Earring
🧈🪰 | Thing | Butterfly
🥶🧍 | Thing | Snowman | freeze
🌊🍉 | Thing | Watermelon
🦷🧚 | Thing | Tooth fairy
🏀🧺 | Thing | Basketball
❤️💔🎵😢 | Thing | Breakup song | sad song | sad love song
🐢🐇🏁 | Story | The Tortoise and the Hare | tortoise and the hare | hare and the tortoise
👧🔴🐺👵 | Story | Little Red Riding Hood | red riding hood
🐷🐷🐷🏠 | Story | The Three Little Pigs | three little pigs
👧🐻🐻🐻🥣 | Story | Goldilocks and the Three Bears | goldilocks
🌱☁️🏰👦 | Story | Jack and the Beanstalk
🍎😴👸7️⃣ | Story | Snow White | snow white and the seven dwarfs
🏹🌳💰 | Story | Robin Hood
🧒🍬🏠🧙‍♀️ | Story | Hansel and Gretel
`.trim().split('\n').map((l) => { const [e, k, ...a] = l.split('|').map((x) => x.trim()); return { e, k, a }; });
