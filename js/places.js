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
