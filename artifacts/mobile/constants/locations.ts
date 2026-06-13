export interface LocationCategory {
  emoji: string;
  category: string;
  places: string[];
}

export const LOCATIONS: LocationCategory[] = [
  {
    emoji: "🏠",
    category: "Home",
    places: [
      "Living Room", "Bedroom", "Kitchen", "Bathroom",
      "Home Office", "Backyard", "Balcony", "Hallway",
      "Wine Cellar", "Master Suite", "Guest Room",
    ],
  },
  {
    emoji: "🏢",
    category: "Office",
    places: [
      "Boardroom", "Private Office", "Break Room", "Hallway",
      "Elevator", "Rooftop Terrace", "Parking Garage",
      "Server Room", "Open Floor Plan", "CEO Suite",
    ],
  },
  {
    emoji: "🍷",
    category: "Restaurant & Bar",
    places: [
      "Private Booth", "Bar Counter", "Outdoor Terrace",
      "Wine Cellar Dining", "VIP Lounge", "Rooftop Bar",
      "Hotel Bar", "Jazz Lounge", "Speakeasy",
    ],
  },
  {
    emoji: "🏨",
    category: "Hotel",
    places: [
      "Hotel Room", "Suite", "Lobby", "Hotel Bar",
      "Rooftop Pool", "Elevator", "Corridor",
      "Spa", "Penthouse", "Concierge Desk",
    ],
  },
  {
    emoji: "🚗",
    category: "Vehicle",
    places: [
      "Parked Car", "Driving", "Back Seat",
      "Private Jet", "Train Compartment", "Yacht Deck",
    ],
  },
  {
    emoji: "🌳",
    category: "Outdoors",
    places: [
      "Park", "Beach", "Garden", "Rooftop", "Alley",
      "Forest Trail", "Cliffside", "Private Pool",
      "Vineyard", "Field at Night",
    ],
  },
  {
    emoji: "🛍️",
    category: "Shop & Public",
    places: [
      "Changing Room", "Quiet Corner", "Gallery",
      "Library Stacks", "Museum After Hours", "Bookshop",
    ],
  },
  {
    emoji: "🏋️",
    category: "Fitness & Wellness",
    places: [
      "Gym", "Yoga Studio", "Sauna", "Locker Room",
      "Swimming Pool", "Spa Treatment Room",
    ],
  },
  {
    emoji: "🎭",
    category: "Entertainment",
    places: [
      "Backstage", "VIP Box", "Empty Theater",
      "After-Party", "Private Club", "Art Gallery After Hours",
    ],
  },
];

export function locationLabel(loc: { category: string; place: string; emoji: string }): string {
  return `${loc.emoji} ${loc.place}`;
}
