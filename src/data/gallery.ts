/** gallery.ts: Clinic photo placeholders. Replace with actual images. */

export interface GalleryItem {
  id: string;
  caption: string;
  alt: string;
  imageUrl: string;
  placeholder: boolean;
}

export const galleryItems: GalleryItem[] = [
  {
    id: "entrance",
    caption: "Clinic entrance & foyer",
    alt: "Welcoming entrance and foyer of Dr. Jansi's Dermverse clinic",
    imageUrl: "/images/clinic-entrance.jpg",
    placeholder: false,
  },
  {
    id: "lobby",
    caption: "Main lobby",
    alt: "Bright and comfortable main lobby at Dr. Jansi's Dermverse",
    imageUrl: "/images/main-lobby.jpg",
    placeholder: false,
  },
  {
    id: "reception",
    caption: "Reception & lounge",
    alt: "Warm reception counter and lounge seating area",
    imageUrl: "/images/clinic-reception.jpg",
    placeholder: false,
  },
  {
    id: "waiting-area",
    caption: "Patient waiting area",
    alt: "Comfortable patient waiting area with natural light",
    imageUrl: "/images/waiting-area.jpg",
    placeholder: false,
  },
  {
    id: "consultation",
    caption: "Private consultation room",
    alt: "Calm private consultation room for patient discussions",
    imageUrl: "/images/clinic-consultation.jpg",
    placeholder: false,
  },
  {
    id: "consent-room",
    caption: "Consent & prep room",
    alt: "Dedicated consent and preparation room",
    imageUrl: "/images/consent-room.jpg",
    placeholder: false,
  },
  {
    id: "treatment",
    caption: "Treatment room",
    alt: "Clinical treatment room with procedure bed and natural light",
    imageUrl: "/images/treatment-room.jpg",
    placeholder: false,
  },
  {
    id: "doctor-clinic",
    caption: "Dr. Jansi at work",
    alt: "Dr. Jansi Priyadharshini A in the clinic",
    imageUrl: "/images/doctor-clinic.jpg",
    placeholder: false,
  },
  {
    id: "clinic-board",
    caption: "Clinic signage",
    alt: "Dr. Jansi's Dermverse clinic board and signage",
    imageUrl: "/images/clinic-board.jpg",
    placeholder: false,
  },
  {
    id: "medicine-cabinet",
    caption: "Dispensary & medicines",
    alt: "Well-stocked dispensary and medicine cabinet",
    imageUrl: "/images/medicine-cabinet.jpg",
    placeholder: false,
  },
  {
    id: "dispensary",
    caption: "Medication area",
    alt: "Organised medication and prescription area",
    imageUrl: "/images/dispensary.jpg",
    placeholder: false,
  },
];
