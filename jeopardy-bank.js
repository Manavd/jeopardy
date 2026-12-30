// Jeopardy's own categories. Live trivia is mixed in with these, and no kind of category comes back for at least five games.
// To add one: a line starting with # and its name, then ten lines of "clue | answer" from easiest to hardest.
// A game uses five of the ten, one from each pair of lines, so a category can be played twice with new clues.
// In no-judge games the wrong choices are the category's other answers, so keep the answers of one kind,
// and make sure only one of the ten fits each clue. Don't put the answer in the clue.
// Categories that share the words before a colon, like "Name That Team", count as one kind.
const JEO_BANK=`
# Before & After
The Caped Crusader and his sidekick, who's also an outlaw of Sherwood Forest | Batman & Robin Hood
Boy wizard with a lightning scar that's also a spinning tool for shaping clay | Harry Potter's Wheel
Simba's story that's also a giant ape on the Empire State Building | The Lion King Kong
Sandwich filling for a kid's lunch that's also a stinging sea creature | Peanut Butter and Jellyfish
Tony Stark's alter ego that's also a shout when a sailor falls off the ship | Iron Man Overboard
Marvel hero with a round shield that's also a song about spacious skies | Captain America the Beautiful
Luke Skywalker's saga that's also a very long Tolstoy novel | Star Wars and Peace
Brad Pitt film you don't talk about that's also a triple-decker lunch | Fight Club Sandwich
Nintendo's jumping plumber who's also the winner of the 1969 Indy 500 | Super Mario Andretti
"SexyBack" singer who's also the biggest Great Lake | Justin Timberlake Superior

# Rhyme Time
An overweight kitty | Fat cat
A furious father | Mad dad
A comedian rabbit | Funny bunny
A thief who only robs libraries | Book crook
A rosy-colored beverage | Pink drink
A twenty-minute tune | Long song
The boss of a gang of robbers | Chief thief
A bargain-priced wool producer | Cheap sheep
A jumbo plane caught in the rain | Wet jet
A bashful insect with wings | Shy fly

# On Loan From Another Language
From German for "children's garden", it's where many kids start school | Kindergarten
From Spanish for "little donkey", it's a stuffed, rolled tortilla | Burrito
From Japanese for "harbor wave", it's a huge and destructive surge of sea | Tsunami
From Hindi and Persian for "leg garment", it's what you wear to bed | Pajamas
From Italian for "scratches", it's writing sprayed on walls | Graffiti
From Malay for "person of the forest", it's a red-haired ape | Orangutan
From Afrikaans for "earth pig", it's an insect eater near the front of the dictionary | Aardvark
From Spanish for "little war", it's fighting by small, irregular bands | Guerrilla
From Norwegian for "sloping track", it's a ski race around gates | Slalom
From Arabic for "reunion of broken parts", it's a branch of math | Algebra

# Mixed-Up Animals
Unscramble LOIN to get this big cat | Lion
Unscramble FLOW to get this pack hunter | Wolf
Unscramble SHORE to get this animal with hooves | Horse
Unscramble SALE to get this swimmer with flippers | Seal
Unscramble NAILS to get this slow garden crawler | Snail
Unscramble TORTE to get this playful river animal | Otter
Unscramble BARGED to get this burrower with a striped face | Badger
Unscramble PAROLED to get this spotted climber | Leopard
Unscramble SOUP COT to get this sea creature | Octopus
Unscramble CAR COON to get this masked trash raider | Raccoon

# Sounds the Same
A female deer, and what you roll out for pizza | Doe and dough
What a clock tells, and an herb for roast chicken | Time and thyme
Seven days, and lacking strength | Week and weak
A story, and what a happy dog wags | Tale and tail
To slow a car, and to smash a plate | Brake and break
A long-eared animal, and what a barber cuts | Hare and hair
A small dried berry, and the flow of a river | Currant and current
The head of a school, and a basic rule | Principal and principle
Not moving, and paper for writing letters | Stationary and stationery
An army officer, and a single piece of corn | Colonel and kernel

# Same Forward and Backward
Twelve o'clock in the daytime | Noon
A mother, for short | Mom
A small, narrow boat for one paddler | Kayak
A tool with a bubble that shows if a shelf is straight | Level
It finds planes by bouncing radio waves off them | Radar
A polite word for a woman | Madam
It spins on top of a helicopter | Rotor
To send a patient on to a specialist | Refer
A compact Honda, or a word for the duties of a citizen | Civic
Musical pieces for one performer | Solos

# Two Words in One
Winter flakes plus a guy: he has a carrot nose | Snowman
Something you read plus a wriggler: a person who loves novels | Bookworm
A yellow spread plus an insect: it starts life as a caterpillar | Butterfly
What burns in a hearth plus an insect: it glows on summer nights | Firefly
A night light in the sky plus a sea swimmer: it has five arms | Starfish
What's at the end of your leg plus a round toy: it's thrown for a touchdown | Football
A stable animal plus a foot covering: it's lucky over a door | Horseshoe
A pirate's box plus an acorn, for one: it's roasted on an open fire | Chestnut
Our daytime star plus something that blooms: its head follows the light | Sunflower
A crisp fall fruit plus a condiment: a side dish for pork chops | Applesauce

# Finish the Proverb
"An apple a day keeps ..." | The doctor away
"The early bird catches ..." | The worm
"Actions speak louder than ..." | Words
"Don't count your chickens before ..." | They hatch
"When in Rome, do as ..." | The Romans do
"A watched pot ..." | Never boils
"Birds of a feather ..." | Flock together
"People who live in glass houses shouldn't ..." | Throw stones
"The road to hell is paved with ..." | Good intentions
"Absence makes the heart ..." | Grow fonder

# Fear Itself
Arachnophobia | Fear of spiders
Claustrophobia | Fear of tight spaces
Acrophobia | Fear of heights
Hydrophobia | Fear of water
Triskaidekaphobia | Fear of the number 13
Coulrophobia | Fear of clowns
Ophidiophobia | Fear of snakes
Cynophobia | Fear of dogs
Trypanophobia | Fear of needles
Nyctophobia | Fear of the dark

# The Company They Keep
Lions gather in one of these | Pride
Wolves hunt in one | Pack
Fish swim in one, no homework needed | School
Bees live and travel together in one | Swarm
Crows form this sinister-sounding group | Murder
Whales travel in one, like peas | Pod
Geese on the ground form one, but in the sky they're a skein | Gaggle
Owls form this group, which sounds like a government body | Parliament
Kangaroos gather in one, like angry villagers | Mob
Flamingos form this showy group | Flamboyance

# What's It Stand For?
On the road: the M in MPH | Miles
On a menu: the L in BLT | Lettuce
On your phone: the G in GPS | Global
At the bank: the A in ATM | Automated
In the lab: the D in DNA | Deoxyribonucleic
In space: the first A in NASA | Aeronautics
On your computer: the U in USB | Universal
In the ocean: the U in SCUBA | Underwater
At a pointer's tip: the L in LASER | Light
On a web address: the H in HTTP | Hypertext

# Mind Your "Q"s
A female monarch | Queen
Twenty-five cents | Quarter
A cheesy folded tortilla | Quesadilla
A kind of zebra with a plain back that died out in the 1880s | Quagga
Soft, wet ground that swallows movie villains | Quicksand
Five babies born at once | Quintuplets
A feather pen | Quill
It means to put out a thirst | Quench
The fewest members who must show up to hold a vote | Quorum
A high-protein grain-like seed from the Andes | Quinoa

# "X" Marks the Spot
Hospital picture of a broken bone | X-ray
Toy instrument you hit with mallets | Xylophone
Microsoft's game console | Xbox
Marvel team led by a professor in a wheelchair | X-Men
Chinese city that's home to the Terracotta Army | Xi'an
Fear or hatred of foreigners | Xenophobia
Persian king who invaded Greece in 480 B.C. | Xerxes
Noble gas with atomic number 54 | Xenon
Company whose name became a verb for photocopying | Xerox
Extreme sports contest with skateboarding and snowboarding events | X Games

# In the "Z" Zone
Striped African animal | Zebra
Lightning-shaped path | Zigzag
Green summer squash | Zucchini
Swiss city known for its banks | Zurich
Metal that coats galvanized steel | Zinc
Masked swordsman who leaves his initial behind | Zorro
Greek god who threw thunderbolts | Zeus
Giant rigid airship like the Hindenburg | Zeppelin
African country whose capital is Lusaka | Zambia
A gentle breeze from the west | Zephyr

# Colorful Phrases
You're this color with envy | Green
You're caught this-handed | Red
A cowardly person has a belly of this color | Yellow
A harmless fib is this kind of lie | White
Once in a moon of this color | Blue
The family misfit is this kind of sheep | Black
A fancy bit of writing is this prose | Purple
A fired worker gets a slip of this color | Pink
A rule that isn't clear is this area | Gray
A lasting marriage reaches this anniversary at 50 years | Golden

# Body Language
Wish an actor good luck by saying "break a ..." | Leg
Something very expensive costs a leg and this | An arm
Stay cheerful by keeping this up | Your chin
Keep quiet by biting this | Your tongue
Ignore somebody by giving them the cold one | Shoulder
Barely escape by the skin of these | Your teeth
Show your feelings by wearing this on your sleeve | Your heart
Work very hard by keeping this to the grindstone | Your nose
A talent for gardening is a green one | Thumb
Hard scrubbing takes this joint's "grease" | Elbow

# Word Mash-Ups
Breakfast plus lunch | Brunch
Smoke plus fog | Smog
Spoon plus fork | Spork
Motor plus hotel | Motel
Web plus log | Blog
Labrador plus poodle | Labradoodle
Situation plus comedy | Sitcom
Information plus commercial | Infomercial
Costume plus play | Cosplay
Modulator plus demodulator | Modem

# World Capitals
The Eiffel Tower's city | Paris
Egypt's capital, near the pyramids of Giza | Cairo
Japan's capital, once called Edo | Tokyo
Canada's capital, in Ontario | Ottawa
Australia's capital, chosen between two rival cities | Canberra
Turkey's capital, though Istanbul is bigger | Ankara
Kenya's capital, with a national park beside it | Nairobi
Peru's capital, founded by Pizarro | Lima
New Zealand's capital, at the tip of the North Island | Wellington
Mongolia's capital, among the world's coldest | Ulaanbaatar

# State Capitals
Capital of Texas, with a live music scene | Austin
Capital of Georgia and home of Coca-Cola | Atlanta
Capital of Hawaii, on the island of Oahu | Honolulu
Capital of California, though Los Angeles is far bigger | Sacramento
Capital of New York State, up the Hudson | Albany
Capital of Alaska, with no road leading in from outside | Juneau
Capital of Tennessee, called Music City | Nashville
Capital of Kentucky, smaller than Louisville and Lexington | Frankfort
Capital of South Dakota, said like something on a dock | Pierre
Capital of Vermont, the smallest of all fifty by population | Montpelier

# Nicknames of the States
The Sunshine State | Florida
The Lone Star State | Texas
The Peach State | Georgia
The Golden State | California
The Garden State | New Jersey
The Last Frontier | Alaska
The Show-Me State | Missouri
The Beaver State | Oregon
The Volunteer State | Tennessee
The First State | Delaware

# City Nicknames
The Big Apple | New York City
The Windy City | Chicago
Sin City | Las Vegas
The Big Easy | New Orleans
The City of Brotherly Love | Philadelphia
The Eternal City | Rome
The Mile High City | Denver
The Emerald City of the Pacific Northwest | Seattle
Motown, or the Motor City | Detroit
Beantown | Boston

# Rivers Run Through It
It flows north through Egypt | Nile
It carved the Grand Canyon | Colorado
Mark Twain piloted steamboats on it | Mississippi
It runs through London | Thames
It carries more water than any other river | Amazon
It runs through Paris | Seine
It's the longest river in Asia | Yangtze
Hindus bathe in it at Varanasi | Ganges
Vienna, Budapest and Belgrade all sit on it | Danube
George Washington crossed it on Christmas night in 1776 | Delaware

# Islands
Its capital is Dublin | Ireland
Bob Marley's home island | Jamaica
Its capital is Havana | Cuba
Lemurs live wild only here, off Africa's east coast | Madagascar
Home of about 900 giant stone heads | Easter Island
It's the largest island in the world that isn't a continent | Greenland
Mount Etna erupts on this Italian island | Sicily
Napoleon died on this lonely Atlantic island | Saint Helena
Darwin studied finches on these Ecuadorian islands | Galapagos
Hindu temples and beaches draw visitors to this Indonesian island | Bali

# Name That Landmark
A gift from France, she lifts a torch over New York Harbor | Statue of Liberty
It has a famous lean of about four degrees | Tower of Pisa
Shah Jahan built this white marble tomb for his wife | Taj Mahal
Gladiators fought in this Roman arena | Colosseum
A ring of huge stones on an English plain | Stonehenge
An Inca city high in the Andes of Peru | Machu Picchu
Four presidents' faces carved in South Dakota granite | Mount Rushmore
A city carved from rose-colored rock in Jordan | Petra
A Cambodian temple complex shown on the nation's flag | Angkor Wat
Gaudí's unfinished church in Barcelona | Sagrada Familia

# Flag Day
A red maple leaf sits in the middle | Canada
A red circle on a white field | Japan
Fifty stars and thirteen stripes | United States
A white cross on a square red flag | Switzerland
A blue six-pointed star between two blue stripes | Israel
An eagle on a cactus, eating a snake | Mexico
A green cedar tree between red stripes | Lebanon
A red dragon on white and green | Wales
The only national flag that isn't a rectangle or square | Nepal
A yellow cross on blue | Sweden

# Money Around the World
It's spent in Japan | Yen
It's spent in India | Rupee
It's spent in the United Kingdom | Pound
It's spent in Germany and France | Euro
It's spent in Mexico | Peso
It's spent in Russia | Ruble
It's spent in South Korea | Won
It's spent in South Africa | Rand
It's spent in Switzerland | Franc
It's spent in Israel | Shekel

# National Park Service
Old Faithful erupts in this first national park | Yellowstone
A mile-deep gorge in Arizona | Grand Canyon
El Capitan and Half Dome rise in this California park | Yosemite
Alligators and airboats fill this Florida wetland | Everglades
America's most visited park straddles Tennessee and North Carolina | Great Smoky Mountains
Spiky desert plants named by Mormon settlers grow in this California park | Joshua Tree
Hike the Narrows and Angels Landing in this Utah park | Zion
North America's lowest and hottest spot | Death Valley
Maine's rocky coast and Cadillac Mountain | Acadia
Home of North America's tallest mountain | Denali

# Volcanoes
It buried Pompeii in A.D. 79 | Vesuvius
It blew its top in Washington State in 1980 | Mount Saint Helens
Japan's tallest peak, seen in countless prints | Mount Fuji
Africa's highest peak, in Tanzania | Kilimanjaro
Sicily's towering, very active peak | Etna
Its 1883 eruption in Indonesia was heard thousands of miles away | Krakatoa
Hawaii's huge "Long Mountain" | Mauna Loa
Its 1991 eruption in the Philippines cooled the planet | Pinatubo
Its 1815 eruption caused the "Year Without a Summer" | Tambora
The snowy giant that towers over Seattle and Tacoma | Mount Rainier

# Border Patrol
It shares the world's longest border with Canada | United States
Spain's neighbor to the west | Portugal
The DMZ separates it from its southern neighbor | North Korea
It lies between the U.S. and Guatemala | Mexico
Haiti's neighbor on the same island | Dominican Republic
Lying between France and Spain, it's tiny and mountainous | Andorra
It's completely surrounded by South Africa | Lesotho
Its only two neighbors are Russia and China | Mongolia
Its only land neighbor is Senegal, on three sides | Gambia
It's Nepal's giant neighbor to the south | India

# Mr. President
His face is on the one-dollar bill | George Washington
He gave the Gettysburg Address | Abraham Lincoln
He was the first Black president | Barack Obama
He was elected to four terms | Franklin D. Roosevelt
He wrote most of the Declaration of Independence | Thomas Jefferson
He resigned in 1974 over Watergate | Richard Nixon
The teddy bear is named after him | Theodore Roosevelt
He was a Hollywood actor before politics | Ronald Reagan
He served two terms with another president in between, the first to do so | Grover Cleveland
He died a month after taking office in 1841 | William Henry Harrison

# First Ladies
She founded the "Let's Move!" campaign against childhood obesity | Michelle Obama
She wore a pillbox hat and restored the White House | Jacqueline Kennedy
She later became a senator and secretary of state | Hillary Clinton
She was the first presidential wife, at Mount Vernon | Martha Washington
She helped write the Universal Declaration of Human Rights | Eleanor Roosevelt
She saved a portrait of Washington from the British in 1814 | Dolley Madison
She urged her husband John to "remember the ladies" | Abigail Adams
She told kids to "Just Say No" to drugs | Nancy Reagan
A treatment center for addiction carries her name | Betty Ford
A former librarian, she started the National Book Festival | Laura Bush

# Women of History
This last queen of ancient Egypt loved Mark Antony | Cleopatra
She refused to give up her bus seat in Montgomery | Rosa Parks
She won Nobel Prizes in both physics and chemistry | Marie Curie
She led enslaved people to freedom on the Underground Railroad | Harriet Tubman
She vanished over the Pacific in 1937 | Amelia Earhart
A teenage peasant, she led French troops and was burned in 1431 | Joan of Arc
The "Lady with the Lamp", she founded modern nursing | Florence Nightingale
Her diary tells of hiding from the Nazis in Amsterdam | Anne Frank
She was the first woman in space | Valentina Tereshkova
Deaf and blind from infancy, she became a famous author | Helen Keller

# What a Year!
Columbus sailed the ocean blue | 1492
The Declaration of Independence was adopted | 1776
Humans first walked on the Moon | 1969
The Titanic sank | 1912
The Berlin Wall came down | 1989
World War II ended | 1945
The U.S. stock market crash set off the Great Depression | 1929
The Normans won the Battle of Hastings | 1066
King John sealed the Magna Carta | 1215
The French stormed the Bastille | 1789

# It's War!
Paul Revere's midnight ride came at the start of this one | American Revolution
Gettysburg was its bloodiest battle | U.S. Civil War
D-Day was a turning point in it | World War II
The Treaty of Versailles ended it | World War I
It ended with the fall of Saigon in 1975 | Vietnam War
It ended in a 1953 armistice along the 38th parallel | Korean War
The British burned the White House during it | War of 1812
Joan of Arc fought in this one, which ran longer than its name says | Hundred Years' War
Florence Nightingale nursed its soldiers in the 1850s | Crimean War
Greeks hid inside a wooden horse to win it | Trojan War

# Ancient Egypt
Kings were buried in these huge triangular tombs | Pyramids
A wrapped and preserved body | Mummy
It has a lion's body and a human head | Sphinx
A king's title | Pharaoh
Picture writing carved on temple walls | Hieroglyphics
The writing sheets made from river reeds | Papyrus
The slab that let scholars read the old writing | Rosetta Stone
This beetle was a lucky charm | Scarab
A carved stone coffin | Sarcophagus
A looped cross that stood for life | Ankh

# When in Rome
He was stabbed on the Ides of March | Julius Caesar
He was the first emperor | Augustus
He's said to have fiddled while the city burned | Nero
Legend says this twin founded the city | Romulus
A slave and gladiator, he led a great revolt | Spartacus
He built a wall across northern Britain | Hadrian
It's said this cruel emperor wanted his horse to be consul | Caligula
He was the first emperor to become a Christian | Constantine
This emperor and Stoic wrote "Meditations" | Marcus Aurelius
This general from Carthage marched elephants over the Alps to attack | Hannibal

# Explorers
He landed in the Bahamas in 1492 | Christopher Columbus
He was the first person to walk on the Moon | Neil Armstrong
His writings told Europe about Kublai Khan's court | Marco Polo
His ships were the first to circle the globe, though he died on the way | Ferdinand Magellan
He reached the South Pole first, in 1911 | Roald Amundsen
He sailed around Africa to reach India in 1498 | Vasco da Gama
A bay and a river in New York are named for him | Henry Hudson
This captain mapped New Zealand and died in Hawaii | James Cook
This Viking reached North America around the year 1000 | Leif Erikson
This Spaniard looked for the Fountain of Youth in Florida | Juan Ponce de León

# Inventors & Inventions
Alexander Graham Bell patented it in 1876 | Telephone
The Wright brothers flew the first one in 1903 | Airplane
Johannes Gutenberg brought this machine to Europe around 1440 | Printing press
Eli Whitney's machine pulled seeds from a fluffy crop | Cotton gin
Alfred Nobel got rich from this explosive | Dynamite
Percy Spencer thought of this kitchen machine when a candy bar melted | Microwave oven
George de Mestral got the idea for it from burrs on his dog | Velcro
Samuel Morse sent "What hath God wrought" on it | Telegraph
Edward Jenner made the first one, against smallpox | Vaccine
Benjamin Franklin invented it to protect buildings in storms | Lightning rod

# Famous Last Names
This Steve started Apple with a man named Wozniak | Jobs
This Bill started Microsoft with Paul Allen | Gates
This Walt drew an early version of a certain mouse | Disney
This Milton made chocolate in Pennsylvania | Hershey
This Henry put America on wheels with the Model T | Ford
This John D. made a fortune in Standard Oil | Rockefeller
This Andrew made a fortune in steel and gave away libraries | Carnegie
This Coco put her name on No. 5 | Chanel
This Levi sold sturdy pants to gold miners | Strauss
This Colonel Harland cooked with 11 herbs and spices | Sanders

# Royal Pains
He had six wives | Henry VIII
Her 70 years on the throne are a British record | Elizabeth II
He lost his head to the guillotine in 1793 | Louis XVI
An era of stiff manners and mourning clothes is named for her | Victoria
He was the last tsar of Russia | Nicholas II
A German-born empress, she ruled Russia for 34 years | Catherine the Great
This French "Sun King" built up Versailles | Louis XIV
She tried to return England to Catholicism, and got a "Bloody" nickname | Mary I
He was king during the American Revolution | George III
He gave up the throne to marry Wallis Simpson | Edward VIII

# The Solar System
It's the one we live on | Earth
It's called the Red Planet | Mars
It has the brightest and widest rings | Saturn
It's the biggest planet | Jupiter
It's the closest planet to the Sun | Mercury
It's the hottest planet, wrapped in thick clouds | Venus
It was called the ninth planet until 2006 | Pluto
It spins tipped over on its side | Uranus
It's the farthest planet from the Sun | Neptune
It's the largest object in the asteroid belt | Ceres

# It's Elemental
Au is its symbol | Gold
You breathe it in, and its symbol is O | Oxygen
It makes party balloons float | Helium
Fe is its symbol | Iron
Diamonds and pencil lead are both made of it | Carbon
Old thermometers held this liquid metal | Mercury
It's the lightest element of all | Hydrogen
Pb is its symbol | Lead
It makes up most of the air | Nitrogen
Bananas are rich in it, and its symbol is K | Potassium

# The Human Body
It pumps your blood | Heart
You have two of these for breathing | Lungs
It's the largest organ of all, and it's on the outside | Skin
It's the longest bone, in your thigh | Femur
It makes bile and cleans your blood | Liver
The kneecap's proper name | Patella
A pair of these filter waste into urine | Kidneys
It makes insulin | Pancreas
This muscle under your lungs causes hiccups | Diaphragm
The colored part of your eye | Iris

# Is There a Doctor in the House?
Teeth are this doctor's business | Dentist
Kids are this doctor's only patients | Pediatrician
Rashes and acne send you here | Dermatologist
Hearts are this doctor's specialty | Cardiologist
Pets are the patients | Veterinarian
Broken bones and bad joints go here | Orthopedist
This doctor puts you to sleep for surgery | Anesthesiologist
This doctor treats cancer | Oncologist
This doctor reads X-rays and MRI scans | Radiologist
This doctor studies the brain and nerves | Neurologist

# The "-ology" of It
The study of living things | Biology
The study of rocks and the Earth | Geology
The study of the mind | Psychology
The study of animals | Zoology
The study of weather | Meteorology
The study of ancient people through what they left buried | Archaeology
The study of insects | Entomology
The study of birds | Ornithology
The study of earthquakes | Seismology
The study of fungi | Mycology

# Measure Up
It measures temperature | Thermometer
A nautical speed of about 1.15 miles per hour | Knot
It has 5,280 feet | Mile
A dozen dozen | Gross
A horse's height is measured in these | Hands
It measures earthquakes and has a scientist's name | Richter scale
It's about three miles, and Jules Verne went 20,000 under the sea | League
It measures the power of light bulbs and amplifiers | Watt
Diamonds are weighed in these | Carats
Loudness is measured in these | Decibels

# You Can Count on It
Sides on a stop sign | 8
Players on the field for one baseball team | 9
Cards in a standard deck, without jokers | 52
Keys on a full-size piano | 88
Degrees in a right angle | 90
Dots on a pair of dice, all added up | 42
Bones in an adult human body | 206
Senators in the U.S. Congress | 100
Squares on a chessboard | 64
Holes on a full golf course | 18

# Shape Up
It has three sides | Triangle
It has five sides, and the U.S. military works in one | Pentagon
It has six sides, like the cells of a honeycomb | Hexagon
It has eight sides | Octagon
A ball is this shape | Sphere
A soup can is this shape | Cylinder
A flattened circle, like a planet's orbit | Ellipse
It has ten sides | Decagon
A donut is this shape in math class | Torus
It has four equal sides but no need for right angles | Rhombus

# Baby Animals
A young cat | Kitten
A young kangaroo | Joey
A young goat | Kid
A young bear | Cub
A young deer | Fawn
A young swan | Cygnet
A young horse of either sex | Foal
A young frog with a tail | Tadpole
A young hare | Leveret
A young eel | Elver

# Gone, but Not Forgotten
Its name means "tyrant lizard king" | Tyrannosaurus rex
It had three horns and a big frill | Triceratops
A flightless bird from Mauritius | Dodo
A hairy elephant relative from the Ice Age | Woolly mammoth
Bony plates ran down its back | Stegosaurus
This big cat had seven-inch fangs | Saber-toothed cat
A striped marsupial hunter from Tasmania | Thylacine
Billions of these birds once darkened American skies | Passenger pigeon
This "thief" in "Jurassic Park" was really turkey-sized | Velociraptor
The biggest shark that ever lived | Megalodon

# Man's Best Friend
Queen Elizabeth II adored these short-legged herders | Corgi
Firehouses and Disney made this spotted breed famous | Dalmatian
This tiny breed is named for a Mexican state | Chihuahua
It's long and low, like a hot dog | Dachshund
Snoopy is one | Beagle
Lassie is one | Rough collie
This Swiss mountain rescuer is drawn with a barrel on its collar | Saint Bernard
Balto, who carried medicine to Nome, was this sled breed | Siberian husky
Scooby-Doo is one | Great Dane
This African hunting breed yodels instead of barking | Basenji

# Birds of a Feather
America's national bird | Bald eagle
It can turn its head about 270 degrees | Owl
It's the biggest bird of all | Ostrich
It gets its pink color from its food | Flamingo
It can hover and fly backward | Hummingbird
A male shows off a fan of eye-spotted tail feathers | Peacock
It's the fastest animal in a dive | Peregrine falcon
It fills its big pouch with fish | Pelican
Edgar Allan Poe's said "Nevermore" | Raven
This fuzzy New Zealander can't fly | Kiwi

# Under the Sea
It has eight arms and three hearts | Octopus
It's the biggest animal ever known | Blue whale
Nemo's kind lives safely among stinging anemones | Clownfish
The male carries the babies in a pouch | Seahorse
It puffs itself up into a spiky ball | Pufferfish
A lure glows in front of its toothy face in the deep | Anglerfish
It has a long spiral tusk, like a unicorn | Narwhal
Pearls grow inside it | Oyster
It walks sideways and pinches | Crab
It's the biggest fish, but it eats tiny plankton | Whale shark

# Creepy Crawlers
It spins a web and has eight legs | Spider
Its bite can spread malaria | Mosquito
It makes honey | Bee
It's red with black spots, and it's good luck | Ladybug
It eats wood and can wreck a house | Termite
The female may eat her mate, and she looks like she's praying | Mantis
It carries many times its weight and lives in a hill | Ant
Its name says it has a hundred legs | Centipede
Its curled tail holds a stinger | Scorpion
It latches on in tall grass and can spread Lyme disease | Tick

# In the Garden
Give a dozen red ones on Valentine's Day | Rose
Holland is famous for fields of them | Tulip
Its seeds are a ballpark snack | Sunflower
You blow its fluffy seeds and make a wish | Dandelion
Red ones honor fallen soldiers in Britain | Poppy
A sweet-smelling purple herb, used to help you sleep | Lavender
"He loves me, he loves me not" petals | Daisy
Vanilla comes from this family of flowers | Orchid
This yellow spring bloom is also called a narcissus | Daffodil
It's a big Easter favorite, with white trumpets | Lily

# Whatever the Weather
A spinning funnel that carried Dorothy to Oz | Tornado
A huge ocean storm with a calm eye | Hurricane
Frozen balls of ice that dent cars | Hail
It flashes before the thunder | Lightning
A heavy snowstorm with strong winds | Blizzard
A cloud that touches the ground | Fog
A long stretch without rain | Drought
The seasonal rains of India | Monsoon
Tall, dark thunderstorm clouds | Cumulonimbus
Thin, wispy clouds high in the sky | Cirrus

# Rock Stars
The hardest natural mineral | Diamond
A red gemstone, and July's birthstone | Ruby
A green gem mined in Colombia | Emerald
Michelangelo carved David from it | Marble
Light volcanic rock that floats and scrubs feet | Pumice
Black volcanic glass | Obsidian
Purple quartz | Amethyst
"Fool's gold" | Pyrite
Fossilized tree sap that trapped the mosquito in "Jurassic Park" | Amber
The White Cliffs of Dover are made of this | Chalk

# Say Cheese!
It goes on top of most pizzas | Mozzarella
It's full of holes | Swiss
It's named for an English village and gorge, and it's often orange | Cheddar
It's crumbled on a Greek salad | Feta
It's hard, Italian and grated over spaghetti | Parmesan
It's soft and French, with a white rind | Brie
It's a Dutch ball in red wax | Edam
It's blue-veined, made from sheep's milk and aged in French caves | Roquefort
It's a squeaky one from Cyprus that you can grill | Halloumi
It's sweet and spreadable, and it's in tiramisu | Mascarpone

# Use Your Noodle
Long and thin, it goes with meatballs | Spaghetti
Little elbows that go with cheese | Macaroni
Square pillows with filling inside | Ravioli
Wide, flat sheets baked in layers | Lasagna
Its name means "little tongues" | Linguine
Shaped like bow ties or butterflies | Farfalle
Tubes cut at an angle, named for a quill pen | Penne
Alfredo sauce goes on these flat ribbons | Fettuccine
It looks like grains of rice | Orzo
Its name means "little ears" | Orecchiette

# World Kitchen
Raw fish and rice from Japan | Sushi
Valencia's saffron rice dish, cooked in a wide pan | Paella
Ukraine's red beet soup | Borscht
Korea's spicy fermented cabbage | Kimchi
Hungary's stew, red with paprika | Goulash
Greece's layers of eggplant, meat and white sauce | Moussaka
Scotland's sheep organs boiled in a stomach | Haggis
Canada's fries with gravy and cheese curds | Poutine
Vietnam's noodle soup, named with three letters | Pho
Ethiopia's spongy, sour flatbread | Injera

# Just Desserts
Italian coffee and cocoa dessert whose name means "pick me up" | Tiramisu
Three scoops of ice cream between two halves of a yellow fruit | Banana split
Custard with a burnt sugar crust | Crème brûlée
Flaky layers of nuts and honey | Baklava
Florida's tart official state pie | Key lime pie
New Orleans pastry buried in powdered sugar | Beignet
Pumpkin's Southern rival at Thanksgiving, full of nuts | Pecan pie
Graham crackers, chocolate and marshmallow by the campfire | S'mores
Cake and ice cream under hot, browned meringue | Baked Alaska
A meringue dessert named for a Russian ballerina | Pavlova

# Fruits & Vegetables
Guacamole starts with it | Avocado
It keeps the doctor away | Apple
It's dried to make raisins | Grape
Popeye gets strong from it | Spinach
Jack-o'-lanterns are carved from it | Pumpkin
It makes you cry when you cut it | Onion
It's the smelly fruit banned on Singapore's trains | Durian
Dried ones are called prunes | Plum
Hummus is made from these | Chickpeas
Its other name is aubergine | Eggplant

# Spice Rack
It makes you sneeze, and it sits next to the salt | Pepper
It's sprinkled on toast with sugar | Cinnamon
It colors curry yellow | Turmeric
It flavors gum, toothpaste and candy canes | Mint
Pesto's main herb | Basil
It's the priciest one in the world | Saffron
It's grated onto eggnog | Nutmeg
Some people think it tastes like soap | Cilantro
It keeps vampires away | Garlic
Its little dried flower buds stud a baked ham | Cloves

# Potent Potables
Tequila, lime and a salted rim | Margarita
Rum, mint, lime and soda from Cuba | Mojito
Gin and vermouth, and Bond wants his shaken | Martini
Champagne and orange juice at brunch | Mimosa
Vodka and tomato juice, with a celery stick | Bloody Mary
Rum, coconut and pineapple | Piña colada
Vodka and orange juice, named after a tool | Screwdriver
Bourbon in a silver cup at the Kentucky Derby | Mint julep
Whiskey, sweet vermouth and bitters, named for a New York borough | Manhattan
Gin, Campari and sweet vermouth | Negroni

# Coffee Break
A tiny, strong shot of it | Espresso
Its name means "milk" in Italian | Latte
Equal parts shot, steamed milk and foam | Cappuccino
A shot thinned with hot water, named for U.S. visitors | Americano
Chocolate joins the milk in this one | Mocha
Its name means "stained" in Italian, for a spot of milk | Macchiato
It won't keep you up at night | Decaf
It steeps for hours without any heat | Cold brew
It's a shot poured over ice cream | Affogato
It's served foamy from a tap, thanks to a gas in the name | Nitro

# Fast Food Nation
Its golden arches stand in over 100 countries | McDonald's
It's "finger lickin' good" | KFC
You can "have it your way" here | Burger King
A red-haired girl in pigtails is on the sign | Wendy's
Order a chalupa here | Taco Bell
Its cows beg you to "Eat Mor Chikin" | Chick-fil-A
"Eat Fresh" was its slogan for footlong sandwiches | Subway
"We have the meats," it says | Arby's
This West Coast burger chain has a secret menu and "Animal Style" fries | In-N-Out
"Love that chicken" from this Louisiana chain | Popeyes

# Slogans
"Just Do It" | Nike
"Think Different" | Apple
"Because You're Worth It" | L'Oréal
"Melts in your mouth, not in your hands" | M&M's
"Like a good neighbor, ... is there" | State Farm
"The Happiest Place on Earth" | Disneyland
"The Breakfast of Champions" | Wheaties
"The Ultimate Driving Machine" | BMW
"The Quicker Picker Upper" | Bounty
"Snap! Crackle! Pop!" | Rice Krispies

# Mascots
A talking lizard sells car insurance for this company | GEICO
A tiger says "They're grrreat!" for this cereal | Frosted Flakes
A bunny beats a drum and keeps going for these | Energizer
A bald, muscled man with an earring mops up for this brand | Mr. Clean
A leprechaun guards this cereal | Lucky Charms
A peanut in a top hat and monocle stands for this brand | Planters
A rabbit is told this cereal is "for kids" | Trix
A white duck quacks this company's name | Aflac
A giant man made of white tires stands for this brand | Michelin
A toucan "follows his nose" to this cereal | Froot Loops

# Car Talk
A prancing horse is on its badge | Ferrari
A three-pointed star is its emblem | Mercedes-Benz
Four linked rings | Audi
It made the Beetle and the microbus | Volkswagen
A raging bull is on its badge | Lamborghini
Its Mustang is named like a wild horse | Ford
Its Civic and Accord are bestsellers | Honda
It made the first Prius | Toyota
A trident is on its grille | Maserati
"Rocket" cars came from this American brand, which closed in 2004 | Oldsmobile

# Toy Box
Plastic bricks from Denmark | LEGO
Her full name is Barbara Millicent Roberts | Barbie
A spring that walks down stairs | Slinky
A colorful twisting puzzle by a Hungarian professor | Rubik's Cube
Turn its two knobs to draw, then shake it clean | Etch A Sketch
It began as a wallpaper cleaner | Play-Doh
It was the first toy advertised on TV, and it once used a real spud | Mr. Potato Head
Parents fought over these "adoptable" dolls in 1983 | Cabbage Patch Kids
Shake it and ask a yes or no question | Magic 8 Ball
Digital pets on a key chain from Japan | Tamagotchi

# Game Closet
Pass Go and collect $200 | Monopoly
Colonel Mustard in the library with a candlestick | Clue
Seven letter tiles and a triple word score | Scrabble
Yell it when you have one card left | Uno
Take over the world with armies and dice | Risk
Pull a block from the tower without knocking it down | Jenga
Remove a funny bone without the buzzer | Operation
Guess where your rival's fleet is hidden | Battleship
Trade sheep for wheat on an island | Catan
Slide down one, climb up the other | Chutes and Ladders

# Movie Quotes
"May the Force be with you" | Star Wars
"I'm the king of the world!" | Titanic
"There's no place like home" | The Wizard of Oz
"Life was like a box of chocolates" | Forrest Gump
"I see dead people" | The Sixth Sense
"You're gonna need a bigger boat" | Jaws
"Here's looking at you, kid" | Casablanca
"You can't handle the truth!" | A Few Good Men
"I'm gonna make him an offer he can't refuse" | The Godfather
"Say hello to my little friend!" | Scarface

# Disney Princesses
She loses a glass slipper | Cinderella
She lives with seven dwarfs | Snow White
She trades her voice for legs | Ariel
She loves books and a beast | Belle
She takes her father's place in the Chinese army | Mulan
She has 70 feet of magic hair | Rapunzel
She kisses a frog in New Orleans | Tiana
She rides a magic carpet with Aladdin | Jasmine
A Scottish archer, she turns her mother into a bear | Merida
She sails to return the heart of Te Fiti | Moana

# Pixar Pals
Buzz and Woody are toys in it | Toy Story
A clownfish searches the ocean for his son | Finding Nemo
A house flies away on balloons | Up
A rat cooks in Paris | Ratatouille
Joy and Sadness run a girl's mind | Inside Out
Mike and Sulley collect screams | Monsters, Inc.
A superhero family hides in the suburbs | The Incredibles
A lonely robot cleans an empty Earth | WALL-E
A boy with a guitar visits the Land of the Dead | Coco
Lightning McQueen gets stuck in Radiator Springs | Cars

# Who's the Villain?
Harry Potter's enemy, "He Who Must Not Be Named" | Voldemort
Batman's foe with green hair and a grin | The Joker
She wants a coat made of Dalmatians | Cruella de Vil
He snapped away half of all life | Thanos
Simba's wicked uncle | Scar
A cannibal doctor who likes Chianti | Hannibal Lecter
He runs a creepy motel in "Psycho" | Norman Bates
A clown who lives in the sewers of Derry | Pennywise
He takes over Nakatomi Plaza in "Die Hard" | Hans Gruber
The cruel head of the ward in "One Flew Over the Cuckoo's Nest" | Nurse Ratched

# Directed by ...
"Jaws" and "E.T." | Steven Spielberg
"Titanic" and "Avatar" | James Cameron
"Pulp Fiction" and "Kill Bill" | Quentin Tarantino
"Psycho" and "The Birds" | Alfred Hitchcock
"Inception" and "Oppenheimer" | Christopher Nolan
"Lady Bird" and "Barbie" | Greta Gerwig
"Goodfellas" and "Taxi Driver" | Martin Scorsese
"Get Out" and "Nope" | Jordan Peele
"The Shining" and "2001: A Space Odyssey" | Stanley Kubrick
"The Grand Budapest Hotel" and "Rushmore" | Wes Anderson

# Superhero Secret Identities
Peter Parker | Spider-Man
Clark Kent | Superman
Bruce Wayne | Batman
Diana Prince | Wonder Woman
Bruce Banner | The Hulk
Steve Rogers | Captain America
T'Challa | Black Panther
Wade Wilson | Deadpool
Matt Murdock | Daredevil
Barry Allen | The Flash

# TV Families
Homer, Marge, Bart, Lisa and Maggie | The Simpsons
Peter, Lois and a talking dog named Brian | The Griffins
Tony is a New Jersey mob boss | The Sopranos
Gomez, Morticia and Wednesday | The Addams Family
Fred, Wilma and Pebbles | The Flintstones
Three boys and three girls in one house with a maid named Alice | The Brady Bunch
Will moved from Philadelphia to live with them in Bel-Air | The Banks family
Ned lost his head, and winter was coming | The Starks
A rich media dynasty fights over the company on "Succession" | The Roys
George, Jane, Judy and Elroy live in the future | The Jetsons

# Sitcom Settings
Dunder Mifflin sells paper here | The Office
Six pals hang out at Central Perk | Friends
Sam pours beer where everybody knows your name | Cheers
Leslie Knope runs things in Pawnee, Indiana | Parks and Recreation
Jerry's apartment and Monk's Cafe | Seinfeld
Korean War army hospital | M*A*S*H
Four retired women share a house in Miami | The Golden Girls
Physicists live across the hall from Penny | The Big Bang Theory
The Rose family's run-down motel | Schitt's Creek
Philadelphia's worst bar, Paddy's Pub | It's Always Sunny

# Cartoon Characters
He lives in a pineapple under the sea | SpongeBob SquarePants
He says "What's up, Doc?" | Bugs Bunny
This Great Dane solves mysteries for snacks | Scooby-Doo
He's always chasing a mouse named Jerry | Tom
He stole picnic baskets at Jellystone Park | Yogi Bear
He says "Beep beep!" and outruns a coyote | Road Runner
He eats lasagna and hates Mondays | Garfield
She explores with a backpack, a map and a monkey named Boots | Dora
This boy genius has a secret lab and a sister, Dee Dee | Dexter
This yellow electric mouse is Ash's partner | Pikachu

# Game On: Video Games
A plumber saves Princess Peach | Super Mario Bros.
Build with blocks and watch out for creepers | Minecraft
A yellow circle eats dots and runs from ghosts | Pac-Man
Falling blocks must fit together | Tetris
Link saves the kingdom of Hyrule | The Legend of Zelda
A fast blue hedgehog collects gold rings | Sonic
100 players drop from a flying bus | Fortnite
Master Chief fights the Covenant | Halo
Cloud Strife fights Sephiroth in its seventh game | Final Fantasy
Two lines and a dot made up this 1972 tennis game | Pong

# Musical Theater
A masked man lives below a Paris theater | The Phantom of the Opera
A founding father raps | Hamilton
The witches of Oz before Dorothy came | Wicked
Jellicle felines sing "Memory" | Cats
Jean Valjean steals bread | Les Misérables
Tevye the milkman sings of tradition | Fiddler on the Roof
Sharks and Jets fight in New York | West Side Story
Danny and Sandy sing about "Summer Nights" | Grease
ABBA songs on a Greek island | Mamma Mia!
Two missionaries are sent to Uganda | The Book of Mormon

# Name That Band
"Bohemian Rhapsody" and "We Will Rock You" | Queen
"Hey Jude" and "Let It Be" | The Beatles
"Dancing Queen" and "Waterloo" | ABBA
"Hotel California" | The Eagles
"Smells Like Teen Spirit" | Nirvana
"(I Can't Get No) Satisfaction" | The Rolling Stones
"Stairway to Heaven" | Led Zeppelin
"Another Brick in the Wall" | Pink Floyd
"Dreams" and "Go Your Own Way" | Fleetwood Mac
"Wonderwall" | Oasis

# Pop Divas
"Bad Romance" and "Poker Face" | Lady Gaga
"Single Ladies" and "Halo" | Beyoncé
"Rolling in the Deep" and "Hello" | Adele
"Umbrella" and "Diamonds" | Rihanna
"Like a Virgin" and "Vogue" | Madonna
"I Will Always Love You" in "The Bodyguard" | Whitney Houston
"All I Want for Christmas Is You" | Mariah Carey
"My Heart Will Go On" | Celine Dion
"Believe" and "If I Could Turn Back Time" | Cher
"Hips Don't Lie" | Shakira

# Strike Up the Band
It has 88 keys | Piano
It has six strings and is good around a campfire | Guitar
You play it under your chin with a bow | Violin
It has a slide instead of buttons | Trombone
It's the biggest brass horn, with the lowest notes | Tuba
Scottish pipers squeeze a bag on this | Bagpipes
Lisa Simpson plays it | Saxophone
It has 47 strings, and angels play it | Harp
The orchestra tunes to this double-reed woodwind | Oboe
It's a small flute with very high notes | Piccolo

# Classical Composers
He wrote music after going deaf, including "Ode to Joy" | Beethoven
"The Nutcracker" and "Swan Lake" | Tchaikovsky
He was a child star who wrote "The Magic Flute" | Mozart
"The Four Seasons" | Vivaldi
The "Hallelujah" chorus | Handel
The "Brandenburg Concertos" | Bach
He wrote operas about a ring and the "Ride of the Valkyries" | Wagner
The opera "Carmen" | Bizet
"Clair de Lune" | Debussy
This Polish pianist's heart is in a Warsaw church | Chopin

# Opening Lines
"Call me Ishmael" | Moby-Dick
"It was the best of times, it was the worst of times" | A Tale of Two Cities
"It was a bright cold day in April, and the clocks were striking thirteen" | 1984
"Mr. and Mrs. Dursley, of number four, Privet Drive" | Harry Potter
"It is a truth universally acknowledged" that a rich single man wants a wife | Pride and Prejudice
"All happy families are alike" | Anna Karenina
"In a hole in the ground there lived" a certain creature | The Hobbit
"All children, except one, grow up" | Peter Pan
"Marley was dead: to begin with" | A Christmas Carol
"Last night I dreamt I went to Manderley again" | Rebecca

# Who Wrote It?
"Romeo and Juliet" | William Shakespeare
"The Cat in the Hat" | Dr. Seuss
"The Shining" and "It" | Stephen King
"The Lord of the Rings" | J.R.R. Tolkien
"The Great Gatsby" | F. Scott Fitzgerald
"Frankenstein" | Mary Shelley
"To Kill a Mockingbird" | Harper Lee
"Murder on the Orient Express" | Agatha Christie
"The Old Man and the Sea" | Ernest Hemingway
"Beloved" | Toni Morrison

# Shakespeare in Love, and Trouble
"To be, or not to be," this prince asks | Hamlet
Two teens in Verona die for love | Romeo and Juliet
Three witches greet this Scottish lord | Macbeth
He says "Et tu, Brute?" | Julius Caesar
A jealous general smothers Desdemona | Othello
An old ruler divides his land among three daughters | King Lear
Shylock demands a pound of flesh | The Merchant of Venice
Puck puts a donkey's head on Bottom | A Midsummer Night's Dream
Prospero raises a storm at sea | The Tempest
Kate meets her match in Petruchio | The Taming of the Shrew

# Once Upon a Time
A girl in a cape meets a wolf on her way to Grandma's | Little Red Riding Hood
She breaks into a house of bears and eats the porridge | Goldilocks
A brother and sister find a candy house | Hansel and Gretel
He trades a cow for magic beans | Jack
His nose grows when he lies | Pinocchio
He spins straw into gold and won't tell his name | Rumpelstiltskin
A finger pricked on a spindle puts her to sleep for 100 years | Sleeping Beauty
He plays a flute to lead away rats, then children | The Pied Piper
An outcast bird grows into a swan | The Ugly Duckling
She feels a tiny vegetable through 20 mattresses | The Princess and the Pea

# Children's Lit
A pig is saved by a spider's writing | Charlotte's Web
Max sails to an island of monsters | Where the Wild Things Are
A bug eats through one apple, two pears and much more | The Very Hungry Caterpillar
A golden ticket gets a boy into Willy Wonka's | Charlie and the Chocolate Factory
Four children walk through a coat closet into Narnia | The Lion, the Witch and the Wardrobe
A bunny says good night to everything, even mush | Goodnight Moon
An apple-bearing friend lets a boy take all it has | The Giving Tree
An orphan girl with red braids comes to Prince Edward Island | Anne of Green Gables
Ralph rides a toy vehicle through a hotel | The Mouse and the Motorcycle
Boys at a camp in Texas dig all day | Holes

# Meet the Detective
He lives at 221B Baker Street | Sherlock Holmes
This teen sleuth drives a blue roadster | Nancy Drew
Agatha Christie's Belgian with a fancy mustache | Hercule Poirot
Agatha Christie's old lady of St. Mary Mead | Miss Marple
TV's rumpled lieutenant with "just one more thing" | Columbo
Angela Lansbury played her on "Murder, She Wrote" | Jessica Fletcher
Daniel Craig's Southern sleuth in "Knives Out" | Benoit Blanc
Humphrey Bogart played him in "The Maltese Falcon" | Sam Spade
Raymond Chandler's Los Angeles private eye | Philip Marlowe
Edgar Allan Poe's Paris sleuth in "The Murders in the Rue Morgue" | C. Auguste Dupin

# Work of Art
Her smile hangs in the Louvre | Mona Lisa
Swirls fill the sky over a sleeping village | The Starry Night
Jesus and his disciples share a table in Milan | The Last Supper
A figure on a bridge holds its face under an orange sky | The Scream
A stern farmer holds a pitchfork beside a woman | American Gothic
Clocks melt in the desert | The Persistence of Memory
A young Dutch model in a blue turban looks over her shoulder | Girl with a Pearl Earring
A bombed Spanish town in black, white and gray | Guernica
Four people sit in a corner diner late at night | Nighthawks
A goddess stands on a scallop shell | The Birth of Venus

# The Artist Is In
He painted the Sistine Chapel ceiling | Michelangelo
He painted soup cans and Marilyn Monroe | Andy Warhol
He cut off part of his own ear | Vincent van Gogh
He helped start Cubism and had a Blue Period | Pablo Picasso
She painted self-portraits with a bold brow | Frida Kahlo
He painted water lilies at Giverny | Claude Monet
She painted huge flowers and New Mexico bones | Georgia O'Keeffe
He dripped and splattered paint on canvas on the floor | Jackson Pollock
He carved "The Thinker" | Auguste Rodin
He painted "The Night Watch" | Rembrandt

# Greek to Me: Gods & Goddesses
King of the gods, with a lightning bolt | Zeus
God of the sea, with a trident | Poseidon
God of the underworld | Hades
Goddess of love | Aphrodite
Goddess of wisdom, with an owl | Athena
Messenger with winged sandals | Hermes
God of the sun and music | Apollo
Goddess of the hunt and the moon | Artemis
God of wine | Dionysus
God of fire and the forge | Hephaestus

# Monsters & Myths
It has one eye | Cyclops
It has snakes for hair | Medusa
It's a horse with a single horn | Unicorn
It's half man, half horse | Centaur
It guards a maze in Crete | Minotaur
It rises from its own ashes | Phoenix
It has three heads and guards the gates of Hades | Cerberus
It grows two heads for each one cut off | Hydra
It has an eagle's head and a lion's body | Griffin
Its song lures sailors onto the rocks | Siren

# Thor's Day: Norse Myths
He swings a hammer called Mjolnir | Thor
One-eyed king of the gods | Odin
A trickster who can change shape | Loki
Hall for warriors who died bravely | Valhalla
Women who choose who dies in battle | Valkyries
The world tree | Yggdrasil
The twilight of the gods, when the world ends | Ragnarok
A rainbow bridge leads to this home of the gods | Asgard
A giant wolf fated to kill the king of the gods | Fenrir
Friday is named for this wife of the king of the gods | Frigg

# Bible Stories
He built an ark | Noah
He killed Goliath with a sling | David
He parted the Red Sea | Moses
He was swallowed by a big fish | Jonah
She ate the forbidden fruit first | Eve
He lost his strength with his hair | Samson
He spent a night in the lions' den | Daniel
He had a coat of many colors | Joseph
He betrayed Jesus for 30 pieces of silver | Judas
She was turned into a pillar of salt | Lot's wife

# Happy Holidays
Kids trick-or-treat | Halloween
Americans eat turkey on a Thursday in November | Thanksgiving
Send hearts and chocolates on February 14 | Valentine's Day
Wear green on March 17 | Saint Patrick's Day
Light a menorah for eight nights | Hanukkah
Hindus fill the night with lamps | Diwali
A meal called iftar ends each day's fast in this month | Ramadan
Families build altars to loved ones in Mexico | Day of the Dead
Punxsutawney Phil checks for his shadow | Groundhog Day
Celebrate the end of slavery on June 19 | Juneteenth

# What's Your Sign?
A lion | Leo
Twins | Gemini
A pair of scales | Libra
A bull | Taurus
Two fish | Pisces
A crab | Cancer
A ram | Aries
An archer | Sagittarius
A water bearer | Aquarius
A sea-goat | Capricorn

# Name That Team: Football
They play in Dallas | Cowboys
They play in Green Bay and wear cheese on their heads | Packers
Tom Brady won six Super Bowls with them | Patriots
Patrick Mahomes throws for them in Kansas City | Chiefs
Pittsburgh's team with a logo on one side of the helmet | Steelers
Fans of this New Orleans team ask "Who dat?" | Saints
A Poe poem gave this Baltimore team its name | Ravens
Fans jump through tables before this team's games near Niagara Falls | Bills
They had a perfect 1972 season in Miami | Dolphins
Their stadium has a pirate ship in Tampa | Buccaneers

# Name That Team: Basketball
Michael Jordan won six titles with them in Chicago | Bulls
Magic, Kobe and LeBron all won with them in Los Angeles | Lakers
A leprechaun is on this Boston team's logo | Celtics
Steph Curry shoots threes for them | Warriors
Shaq and Dwyane Wade won with them in Miami | Heat
Tim Duncan won five titles with them in San Antonio | Spurs
They're Canada's only team | Raptors
They play at Madison Square Garden | Knicks
Dirk Nowitzki spent 21 seasons with them in Dallas | Mavericks
Their name fits New Orleans, but they play in Utah | Jazz

# Name That Team: Baseball
Babe Ruth and Derek Jeter wore their pinstripes | Yankees
They play at Fenway Park | Red Sox
They ended a 108-year title drought in 2016 | Cubs
They left Brooklyn for Los Angeles | Dodgers
Hank Aaron hit his 715th homer for them in Atlanta | Braves
Their home run apple rises in Queens | Mets
Two birds sit on a bat on this St. Louis team's jersey | Cardinals
Fans kayak in McCovey Cove outside their park | Giants
They play in Houston, with a train in the outfield | Astros
Their racing sausages run in Milwaukee | Brewers

# Which Sport?
Birdie, eagle and bogey | Golf
Love, deuce and advantage | Tennis
Strike, spare and gutter | Bowling
Touchdown and field goal | Football
Slam dunk and free throw | Basketball
Puck and power play | Ice hockey
Scrum, try and lineout | Rugby
Wicket, googly and over | Cricket
Broom, stone and house | Curling
Épée, foil and saber | Fencing

# Sports Legends
He floated like a butterfly and stung like a bee | Muhammad Ali
He won 23 Olympic golds in the pool | Michael Phelps
She won 23 Grand Slam singles titles | Serena Williams
He's the fastest man ever over 100 meters | Usain Bolt
She has a gymnastics move, or several, named after her | Simone Biles
He's hockey's "Great One" | Wayne Gretzky
He won three World Cups with Brazil | Pelé
He broke baseball's color barrier in 1947 | Jackie Robinson
He won four golds at the 1936 Berlin Olympics | Jesse Owens
He won the Masters at 21 by 12 strokes | Tiger Woods

# Olympic Host Cities
2016 Summer Games, in Brazil | Rio de Janeiro
2012 Summer Games, in England | London
1996 Summer Games, in Georgia | Atlanta
2008 Summer Games, in China | Beijing
2000 Summer Games, in Australia | Sydney
First modern Games, in 1896 | Athens
2010 Winter Games, in Canada | Vancouver
1992 Summer Games, in Spain | Barcelona
2002 Winter Games, in Utah | Salt Lake City
1980 "Miracle on Ice" | Lake Placid

# Dance Fever
Three beats to a bar, and Vienna loves it | Waltz
It takes two, in Buenos Aires | Tango
Tutus and pointe shoes | Ballet
Brazil's Carnival dance | Samba
Its name is also a chip dip | Salsa
Metal plates on the shoes | Tap
Spain's fiery one with stamping and guitar | Flamenco
The roaring '20s dance named for a South Carolina city | Charleston
How low can you go under the bar? | Limbo
Hawaiian hips tell a story | Hula

# Hats Off!
A cowboy's wide-brimmed one | Stetson
A French artist's flat, round one | Beret
A graduate's square, flat one | Mortarboard
Mexico's very wide one | Sombrero
A chef's tall white one | Toque
Charlie Chaplin's round, hard one | Bowler
Sherlock Holmes's two-billed one | Deerstalker
A red, tasseled one from Morocco | Fez
A straw one that's really from Ecuador | Panama
A Scottish one with a pom-pom | Tam-o'-shanter

# Closet Case
Denim pants | Jeans
A Scottish man's pleated skirt | Kilt
A Japanese robe with a wide sash | Kimono
An Indian woman's long, draped cloth | Sari
A formal black suit with a bow tie | Tuxedo
A Mexican blanket with a hole for the head | Poncho
Tight stretchy pants for yoga | Leggings
A Roman citizen's draped robe | Toga
A knitted jacket with buttons down the front | Cardigan
Knee-length shorts named for an Atlantic island | Bermudas

# Tool Time
Hit nails with it | Hammer
Cut wood with its teeth | Saw
Turn a slotted fastener with it | Screwdriver
Tighten a bolt with it | Wrench
Unclog the toilet with it | Plunger
Smooth wood with this rough paper | Sandpaper
Pry a stubborn board loose with this iron bar | Crowbar
Shape wood by hitting this blade with a mallet | Chisel
Melt metal to join two wires with it | Soldering iron
Hold a board steady on the workbench with it | Clamp

# All Aboard
A flying machine with spinning blades on top | Helicopter
It goes underwater and has a periscope | Submarine
Venice's long, narrow boat | Gondola
A small motor scooter from Italy, named for a wasp | Vespa
It rides on a cushion of air | Hovercraft
It has one wheel | Unicycle
Three wheels and a driver take you around Bangkok | Tuk-tuk
Dogs pull it across the snow | Sled
It has no engine and rides the wind | Glider
San Francisco's hills are climbed by it | Cable car

# Home Sweet Home
An Arctic one made of snow blocks | Igloo
A Plains tribe's cone-shaped tent | Tipi
A king and his moat | Castle
A Mongolian herder's round felt tent | Yurt
A grand country house with a lord and servants | Manor
A Swiss mountain house | Chalet
A Spanish ranch house | Hacienda
A top-floor city apartment | Penthouse
Dorothy's kind of home in Kansas | Farmhouse
A pioneer's place built from tree trunks | Log cabin

# The Internet
You search with it, and it's also a verb | Google
You watch cat videos and tutorials on it | YouTube
Anyone can edit this encyclopedia | Wikipedia
Mark Zuckerberg started it in a Harvard dorm | Facebook
Short dance videos made it huge | TikTok
It began as an online bookstore | Amazon
It started by mailing DVDs in red envelopes | Netflix
Its blue bird was replaced by an X | Twitter
It calls itself "the front page of the internet" | Reddit
Sellers auction almost anything on it | eBay

# Internet Slang
Laughing out loud | LOL
Be right back | BRB
In my opinion | IMO
Shaking my head | SMH
Too long; didn't read | TL;DR
For your information | FYI
Fear of missing out | FOMO
Greatest of all time | GOAT
Ask me anything | AMA
Away from keyboard | AFK

# Nobel Prize Winners
He gave the "I Have a Dream" speech | Martin Luther King Jr.
He came up with E=mc² | Albert Einstein
She cared for the poor of Calcutta | Mother Teresa
He went from prison to president of South Africa | Nelson Mandela
She was 17 when she won for girls' education | Malala Yousafzai
He won for literature, but he's a singer-songwriter | Bob Dylan
He discovered penicillin | Alexander Fleming
He wrote "One Hundred Years of Solitude" | Gabriel García Márquez
He trained dogs to drool at a bell | Ivan Pavlov
He's Tibet's exiled spiritual leader | Dalai Lama

# What's That Company?
It makes the iPhone | Apple
It makes the PlayStation | Sony
It makes the Switch | Nintendo
It makes the Galaxy phone | Samsung
It makes Windows and the Xbox | Microsoft
It makes the Model 3 and the Cybertruck | Tesla
It sells flat-pack furniture with Swedish names | IKEA
It makes the 747 | Boeing
It makes Post-it Notes | 3M
It makes Tide, Crest and Pampers | Procter & Gamble

# Famous Pairs
Peanut butter's partner | Jelly
Batman's sidekick | Robin
Bonnie's partner in crime | Clyde
Salt's partner | Pepper
Bert's best friend | Ernie
Sherlock Holmes's partner | Dr. Watson
Simon's singing partner | Garfunkel
Thelma's road trip friend | Louise
Lewis's partner on the way west | Clark
Tristan's true love | Isolde

# Three of a Kind
Rock, paper and this | Scissors
Snap, Crackle and this | Pop
Stop, drop and this | Roll
Red, white and this | Blue
Bacon, lettuce and this | Tomato
Larry, Curly and this Stooge | Moe
Harry, Ron and this friend | Hermione
Athos, Porthos and this Musketeer | Aramis
Gold, frankincense and this | Myrrh
The Niña, the Pinta and this ship | Santa Maria

# On the Job
This person fixes your leaky pipes | Plumber
This person cuts and sells meat | Butcher
This person flies the plane | Pilot
This person shoes horses | Farrier
This person fits your new glasses | Optician
This person arranges and sells flowers | Florist
This person serves wine at a fancy restaurant | Sommelier
This person stuffs dead animals for display | Taxidermist
This person makes maps | Cartographer
This person makes barrels | Cooper

# Laws of the Land: The Constitution
The First Amendment protects this freedom to talk | Speech
The Second protects the right to bear these | Arms
The Thirteenth ended this | Slavery
The Nineteenth gave this group the vote | Women
The Eighteenth banned this, and the Twenty-first brought it back | Alcohol
The Fifth lets you stay silent so you don't do this to yourself | Incriminate
The Twenty-second limits a president to two of these | Terms
The Sixteenth allows the federal government to collect this | Income tax
The Eighth bans excessive bail and cruel and unusual kinds of this | Punishment
The Twenty-sixth lowered this to 18 | Voting age

# Wild West
Gold was found at Sutter's Mill in this state in 1848 | California
A mail service of fast riders ran for just 18 months | Pony Express
Its 1881 gunfight took place in Tombstone | O.K. Corral
Davy Crockett died defending it in 1836 | The Alamo
Settlers followed it 2,000 miles to the Northwest | Oregon Trail
Custer made his "last stand" here in 1876 | Little Bighorn
Billy the Kid was shot at this New Mexico spot | Fort Sumner
The transcontinental railroad was joined with a golden spike in this state | Utah
Wild Bill Hickok was shot playing poker in this Dakota town | Deadwood
Wyatt Earp kept the peace in this Kansas cow town | Dodge City

# Colleges & Universities
The oldest one in America, near Boston | Harvard
Its Bulldogs play in New Haven | Yale
Silicon Valley grew up around it | Stanford
Its Blue Devils play basketball in Durham | Duke
Touchdown Jesus overlooks its Fighting Irish | Notre Dame
Thomas Jefferson founded it in Charlottesville | University of Virginia
Its Crimson Tide play in Tuscaloosa | Alabama
Its Buckeyes play in Columbus | Ohio State
Stephen Hawking taught at this old English one, a rival of Oxford | Cambridge
Its Longhorns play in Austin | Texas

# Space Race
The Soviets' first satellite, in 1957 | Sputnik
NASA's program that landed on the Moon | Apollo
The first person in space | Yuri Gagarin
The second man to walk on the Moon | Buzz Aldrin
The first dog in orbit | Laika
The first American to orbit Earth | John Glenn
The first American woman in space | Sally Ride
The telescope launched in 1990 | Hubble
The rover that landed on Mars in 2021 | Perseverance
The first probe to reach interstellar space, in 2012 | Voyager 1

# Superstitions
Breaking one brings seven years of bad luck | Mirror
Don't open one indoors | Umbrella
Don't walk under one | Ladder
Throw a pinch of it over your left shoulder | Salt
Find one with four leaves for good luck | Clover
Pick one up off the street, heads up, for luck | Penny
Knock on it | Wood
Don't let this dark animal cross your path | Black cat
Make a wish when you pull this from a turkey | Wishbone
Carry this furry charm from a bunny | Rabbit's foot
`;
// Turns the text above into a list of {n, q: [[clue, answer], ...]}.
function jeoBank(text=JEO_BANK){
  return text.trim().split(/\n\s*\n/).map(block=>{
    const [head,...rows]=block.trim().split('\n');
    return {n:head.replace(/^#\s*/,''),q:rows.map(r=>r.split(' | '))};
  });
}
if(typeof module==='object')module.exports={JEO_BANK,jeoBank};
