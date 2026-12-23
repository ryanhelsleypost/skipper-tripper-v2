// Restaurant suggestions, carried over from Skipper 1.0. Suggestions only: places open, close and rename,
// so every list also offers "Type a name", and names used on your own trips come first.
const RESTAURANTS = {
  "Magic Kingdom": {
    b: ["Cinderella's Royal Table", "The Crystal Palace", "Be Our Guest", "Cosmic Ray's Starlight Café"],
    l: ["Be Our Guest", "The Crystal Palace", "Skipper Canteen", "Pecos Bill Tall Tale Inn", "Liberty Tree Tavern", "The Plaza Restaurant", "Cosmic Ray's Starlight Café", "Columbia Harbour House"],
    d: ["Cinderella's Royal Table", "Be Our Guest", "The Crystal Palace", "Liberty Tree Tavern", "Tony's Town Square Restaurant", "Skipper Canteen", "The Plaza Restaurant"],
  },
  "EPCOT": {
    b: ["Akershus Royal Banquet Hall", "Sunshine Seasons", "Connections Café", "Les Halles Boulangerie-Patisserie"],
    l: ["Via Napoli Ristorante e Pizzeria", "Le Cellier Steakhouse", "Garden Grill", "Coral Reef Restaurant", "Space 220", "Biergarten Restaurant", "Nine Dragons Restaurant", "Sunshine Seasons", "Spice Road Table", "Takumi-Tei"],
    d: ["Via Napoli Ristorante e Pizzeria", "Le Cellier Steakhouse", "Garden Grill", "Coral Reef Restaurant", "Space 220", "Biergarten Restaurant", "Teppan Edo", "Spice Road Table", "Rose & Crown Pub", "La Hacienda de San Angel"],
  },
  "Hollywood Studios": {
    b: ["Hollywood & Vine", "Woody's Lunch Box", "The Hollywood Brown Derby Lounge"],
    l: ["Sci-Fi Dine-In Theater Restaurant", "Hollywood Brown Derby", "50's Prime Time Café", "Oga's Cantina", "Woody's Lunch Box", "PizzeRizzo", "Baseline Tap House", "Docking Bay 7 Food and Cargo"],
    d: ["Sci-Fi Dine-In Theater Restaurant", "Hollywood Brown Derby", "50's Prime Time Café", "Mama Melrose's Ristorante Italiano", "Oga's Cantina", "The Smokehouse"],
  },
  "Animal Kingdom": {
    b: ["Tusker House Restaurant", "Rainforest Café", "Tiffins"],
    l: ["Tusker House Restaurant", "Yak & Yeti Restaurant", "Satu'li Canteen", "Flame Tree Barbecue", "Harambe Market", "Restaurantosaurus"],
    d: ["Tusker House Restaurant", "Tiffins Restaurant", "Yak & Yeti Restaurant", "Satu'li Canteen", "Rainforest Café"],
  },
  "Disney Springs": {
    b: ["The BOATHOUSE", "Raglan Road Irish Pub", "Maria & Enzo's Ristorante"],
    l: ["The BOATHOUSE", "Frontera Cocina", "T-REX Café", "Rainforest Café", "Wolfgang Puck Bar & Grill", "STK Orlando", "Morimoto Asia", "Paddlefish"],
    d: ["The BOATHOUSE", "Frontera Cocina", "Morimoto Asia", "STK Orlando", "T-REX Café", "Planet Hollywood", "Wine Bar George", "Paddlefish", "Raglan Road Irish Pub"],
  },
  "Water parks": {
    l: ["Leaning Palms (Typhoon Lagoon)", "Lottawatta Lodge (Blizzard Beach)", "Typhoon Tilly's"],
  },
  "On the ship": {
    b: ["Cabanas", "Palo", "Room Service", "Palo Brunch"],
    l: ["Cabanas", "Flo's V8 Café", "Pinocchio's Pizzeria", "Eye Scream"],
    d: ["Animator's Palate", "Enchanted Garden", "Royal Palace / Royal Court", "Palo", "Remy", "Palo Dinner"],
  },
};

// Lightning Lane rides by park, from Skipper 1.0 (last checked there in August 2026). No prices are kept here on purpose.
const LANES = {
  "Magic Kingdom": {
    "Tier 1, pick one": [
      "Jungle Cruise",
      "Peter Pan's Flight",
      "Space Mountain",
      "Tiana's Bayou Adventure"
    ],
    "Tier 2": [
      "The Barnstormer",
      "Buzz Lightyear's Space Ranger Spin",
      "Dumbo the Flying Elephant",
      "The Haunted Mansion",
      "it's a small world",
      "Mad Tea Party",
      "The Many Adventures of Winnie the Pooh",
      "Mickey's PhilharMagic",
      "Monsters Inc. Laugh Floor",
      "Pirates of the Caribbean",
      "Tomorrowland Speedway",
      "Under the Sea ~ Journey of the Little Mermaid"
    ],
    "Bought on its own": [
      "Seven Dwarfs Mine Train",
      "TRON Lightcycle / Run"
    ]
  },
  "EPCOT": {
    "Tier 1, pick one": [
      "Frozen Ever After",
      "Remy's Ratatouille Adventure",
      "Test Track"
    ],
    "Tier 2": [
      "Disney and Pixar Short Film Festival",
      "Journey Into Imagination with Figment",
      "Living with the Land",
      "Mission: SPACE",
      "Soarin' Around the World",
      "Spaceship Earth",
      "The Seas with Nemo & Friends",
      "Turtle Talk with Crush"
    ],
    "Bought on its own": [
      "Guardians of the Galaxy: Cosmic Rewind"
    ]
  },
  "Hollywood Studios": {
    "Tier 1, pick one": [
      "Mickey & Minnie's Runaway Railway",
      "Millennium Falcon: Smugglers Run",
      "Rock 'n' Roller Coaster Starring The Muppets",
      "Slinky Dog Dash"
    ],
    "Tier 2": [
      "Alien Swirling Saucers",
      "Beauty and the Beast Live on Stage",
      "For the First Time in Forever: A Frozen Sing-Along Celebration",
      "Indiana Jones Epic Stunt Spectacular",
      "The Little Mermaid – A Musical Adventure",
      "Star Tours – The Adventures Continue",
      "The Twilight Zone Tower of Terror",
      "Toy Story Mania!"
    ],
    "Bought on its own": [
      "Star Wars: Rise of the Resistance"
    ]
  },
  "Disneyland Park": {
    "Multi Pass": [
      "Autopia",
      "Big Thunder Mountain Railroad",
      "Buzz Lightyear Astro Blasters",
      "Haunted Mansion",
      "Indiana Jones Adventure",
      "it's a small world",
      "Matterhorn Bobsleds",
      "Millennium Falcon: Smugglers Run",
      "Roger Rabbit's Car Toon Spin",
      "Space Mountain",
      "Star Tours – The Adventures Continue",
      "Tiana's Bayou Adventure"
    ],
    "Bought on its own": [
      "Star Wars: Rise of the Resistance"
    ]
  },
  "California Adventure": {
    "Multi Pass": [
      "Goofy's Sky School",
      "Grizzly River Run",
      "Guardians of the Galaxy – Mission: BREAKOUT!",
      "Incredicoaster",
      "Monsters, Inc. Mike & Sulley to the Rescue!",
      "Soarin' Around the World",
      "Toy Story Midway Mania!",
      "WEB SLINGERS: A Spider-Man Adventure"
    ],
    "Bought on its own": [
      "Radiator Springs Racers"
    ]
  },
  "Animal Kingdom": {
    "Multi Pass": [
      "Zootopia: Better Zoogether!",
      "Celebration of the Festival of the Lion King",
      "Expedition Everest",
      "Feathered Friends in Flight!",
      "Finding Nemo: The Big Blue... and Beyond!",
      "Kali River Rapids",
      "Kilimanjaro Safaris",
      "Na'vi River Journey"
    ],
    "Bought on its own": [
      "Avatar Flight of Passage"
    ]
  }
};

const AIRLINES = ["Alaska Airlines", "Allegiant Air", "American Airlines", "Avelo Airlines", "Breeze Airways", "Delta Air Lines", "Frontier Airlines", "Hawaiian Airlines", "JetBlue Airways", "Southwest Airlines", "Spirit Airlines", "Sun Country Airlines", "United Airlines", "Air Canada", "British Airways", "Lufthansa", "Virgin Atlantic", "WestJet"];
const AIRPORTS = {"LAX": "Los Angeles International", "ONT": "Ontario International (Inland Empire)", "SNA": "John Wayne / Orange County", "BUR": "Hollywood Burbank", "LGB": "Long Beach", "MCO": "Orlando International (Walt Disney World)", "HNL": "Daniel K. Inouye / Honolulu (Aulani)", "OGG": "Maui (Kahului)", "CDG": "Paris Charles de Gaulle (Disneyland Paris)", "ORY": "Paris Orly (Disneyland Paris)", "IAH": "Houston George Bush Intercontinental", "HOU": "Houston Hobby", "DFW": "Dallas/Fort Worth", "ORD": "Chicago O’Hare", "ATL": "Atlanta Hartsfield-Jackson", "JFK": "New York JFK", "MIA": "Miami International", "SEA": "Seattle-Tacoma", "SFO": "San Francisco International", "DEN": "Denver International", "PHX": "Phoenix Sky Harbor"};

// Airports people fly into for each resort, offered before any flight is added.
const NEAR = { wdw: ['MCO'], dlr: ['SNA', 'LAX', 'ONT', 'LGB'] };
// Ticketed evenings, by resort. Names only: dates and prices change every year.
const EVENTS = {
  wdw: ['Disney After Hours', "Mickey's Not-So-Scary Halloween Party", "Mickey's Very Merry Christmas Party", 'Disney Jollywood Nights', 'H2O Glow After Hours'],
  dlr: ['Disneyland After Dark', 'Oogie Boogie Bash'],
};

// Disney Cruise Line ships, home ports, routes and stops. Names only; anything else can be typed.
const SHIPS = ['Disney Magic', 'Disney Wonder', 'Disney Dream', 'Disney Fantasy', 'Disney Wish', 'Disney Treasure', 'Disney Destiny', 'Disney Adventure'];
const HOME_PORTS = ['Port Canaveral', 'Fort Lauderdale', 'Galveston', 'San Diego', 'San Juan', 'Vancouver', 'Barcelona', 'Civitavecchia', 'Southampton', 'Singapore'];
const ROUTES = ['Bahamas', 'Eastern Caribbean', 'Western Caribbean', 'Southern Caribbean', 'Bermuda', 'Baja', 'Mexican Riviera', 'Alaska', 'Mediterranean', 'Northern Europe', 'Transatlantic'];
const PORTS = {
  'Disney stops': ['Castaway Cay', 'Lookout Cay'],
  'Caribbean and Bahamas': ['Nassau', 'Cozumel', 'Costa Maya', 'Progreso', 'Grand Cayman', 'Falmouth', 'Key West', 'San Juan', 'St. Thomas', 'St. Maarten', 'Tortola', 'St. Kitts', 'Antigua', 'St. Lucia', 'Barbados', 'Aruba', 'Curaçao', 'Bermuda'],
  'Mexico, Pacific side': ['Cabo San Lucas', 'Puerto Vallarta', 'Mazatlán', 'Ensenada', 'Catalina Island'],
  'Alaska and Canada': ['Juneau', 'Skagway', 'Ketchikan', 'Icy Strait Point', 'Sitka', 'Victoria'],
};
const NIGHTS = ['Pirate Night', 'Formal night', 'Semi-formal night', 'Cruise casual'];

// Usual park hours by month (January first), from 2026: [Monday to Thursday, Friday to Sunday], or one for both.
// Only a stand-in until real hours are entered. Nights that close early for ticketed parties are ignored.
// Sources: eatsleepdisney.com and wdwmagic.com (Walt Disney World), mickeyalerts.com, allears.net and ourfamilytravelblog.com (Disneyland).
const SAME = x => Array(12).fill(x), LATE = '9 AM to 9 PM', W = '10 AM to 5 PM', WS = '10 AM to 7 PM';
const dl = (a, b) => [`8 AM to ${a}`, `8 AM to ${b}`];
const USUAL_HOURS = {
  'Magic Kingdom': [LATE, LATE, '9 AM to 9:30 PM', ...Array(8).fill('9 AM to 10 PM'), '8 AM to 11 PM'],
  'EPCOT': SAME(LATE), 'Hollywood Studios': SAME(LATE),
  'Animal Kingdom': [...Array(11).fill('8 AM to 6 PM'), '8 AM to 8 PM'],
  'Typhoon Lagoon': [W, W, W, W, W, WS, WS, WS, W, W, W, W], 'Blizzard Beach': [W, W, W, W, W, WS, WS, WS, W, W, W, W],
  'Disneyland Park': [dl('11 PM', '11 PM'), dl('10 PM', '12 AM'), dl('11 PM', '12 AM'), dl('10 PM', '11 PM'), dl('11 PM', '12 AM'), ...Array(3).fill(dl('12 AM', '12 AM')), dl('11 PM', '11 PM'), dl('11 PM', '12 AM'), dl('11 PM', '11 PM'), dl('12 AM', '12 AM')],
  'California Adventure': [...Array(5).fill(dl('9 PM', '10 PM')), ...Array(3).fill(dl('10 PM', '10 PM')), dl('9 PM', '9 PM'), dl('9 PM', '10 PM'), dl('9 PM', '10 PM'), dl('10 PM', '10 PM')],
};
const usualHours = (park, date) => { const d = toDate(date), m = (USUAL_HOURS[park] || [])[d.getMonth()]; return !m ? '' : typeof m === 'string' ? m : m[[0, 5, 6].includes(d.getDay()) ? 1 : 0]; };

const RENTALS = ['Alamo', 'Avis', 'Budget', 'Dollar', 'Enterprise', 'Hertz', 'National', 'Payless', 'Sixt', 'Thrifty'];

// Costs you can drop in from "Add a cost", from Skipper 1.0's lists. Nothing here is added on its own, and none has a price.
// [name, what the trip needs for it to be offered]
const COST_PICKS = {
  'Pay ahead': [['Flights'], ['Hotel'], ['Rental car'], ['Parking'], ['Park tickets', 'parks'], ['Event tickets'], ['Cruise fare', 'cruise'], ['Crew tips', 'cruise'], ['Fish Extender gifts', 'cruise'], ['Travel insurance'], ['Animal care']],
  'Set aside for the trip': [['Meals and snacks'], ['Souvenirs and merch'], ['Lightning Lane', 'parks'], ['Excursions'], ['Palo', 'dcl'], ['Drinks', 'cruise'], ['Specialty dining', 'cruise'], ['Rides'], ['Photos'], ['Spa'], ['Cash tips'], ['Extras']],
};
