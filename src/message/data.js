export const conversations = [
  {
    id: 1,
    name: "David Okafor",
    role: "Property Agent",
    avatar: "DO",
    property: "3 Bedroom Apartment in Lekki",
    time: "5 min ago",
    unread: true,
    lastMessage:
      "Hello, the property you asked about is still available.",
    messages: [
      {
        id: 1,
        sender: "them",
        message:
          "Hello, the property you asked about is still available.",
        time: "10:15 AM",
        date: "October 6, 2026",
      },
      {
        id: 2,
        sender: "me",
        message:
          "Good morning David, thank you. I am still interested in the property.",
        time: "10:18 AM",
        date: "October 6, 2026",
      },
      {
        id: 3,
        sender: "them",
        message:
          "Great. Would you like to schedule an inspection for tomorrow?",
        time: "10:20 AM",
        date: "October 6, 2026",
      },
    ],
  },

  {
    id: 2,
    name: "Sarah Williams",
    role: "Property Agent",
    avatar: "SW",
    property: "Luxury Apartment in Ikoyi",
    time: "32 min ago",
    unread: true,
    lastMessage:
      "Would you like to schedule an inspection for Saturday?",
    messages: [
      {
        id: 1,
        sender: "them",
        message:
          "Would you like to schedule an inspection for Saturday?",
        time: "9:32 AM",
        date: "October 6, 2026",
      },
      {
        id: 2,
        sender: "me",
        message:
          "Yes, Saturday works perfectly for me.",
        time: "9:40 AM",
        date: "October 6, 2026",
      },
    ],
  },

  {
    id: 3,
    name: "Michael Ade",
    role: "Property Owner",
    avatar: "MA",
    property: "Modern Apartment in Victoria Island",
    time: "2 hrs ago",
    unread: false,
    lastMessage:
      "Thank you for your interest in the apartment.",
    messages: [
      {
        id: 1,
        sender: "them",
        message:
          "Thank you for your interest in the apartment.",
        time: "8:30 AM",
        date: "October 6, 2026",
      },
      {
        id: 2,
        sender: "me",
        message:
          "You're welcome. I would love to know more about the property.",
        time: "8:42 AM",
        date: "October 6, 2026",
      },
    ],
  },
];