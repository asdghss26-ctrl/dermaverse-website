/** reels.ts: Dr. Jansi's Instagram Reels data. Replace placeholder links & covers when confirmed. */

export interface InstagramReel {
  id: string;
  title: string;
  topic: string;
  duration: string;
  reelUrl: string;
  coverImage: string;
  alt: string;
  placeholder: boolean;
}

export const instagramReels: InstagramReel[] = [
  {
    id: "reel-1",
    title: "Viral Beauty Hacks (Safe or Dangerous)",
    topic: "Skin Health",
    duration: "Reel",
    reelUrl: "https://www.instagram.com/reel/DgNHGmPPgVR/",
    coverImage: "/images/reels/viral-beauty-hacks.jpg",
    alt: "Dr. Jansi on Viral Beauty Hacks: Safe or Dangerous",
    placeholder: false,
  },
  {
    id: "reel-2",
    title: "Melasma (Myth or Fact)",
    topic: "Pigmentation",
    duration: "Reel",
    reelUrl: "https://www.instagram.com/reel/DfE_Qz7PyJv/",
    coverImage: "/images/reels/melasma-myth-or-fact.jpg",
    alt: "Dr. Jansi on Melasma: Myth or Fact",
    placeholder: false,
  },
  {
    id: "reel-3",
    title: "Chemical Peel (Safe or Not)",
    topic: "Treatments",
    duration: "Reel",
    reelUrl: "https://www.instagram.com/reel/DeZNfJpvsXH/",
    coverImage: "/images/reels/chemical-peel-safe-or-not.jpg",
    alt: "Dr. Jansi on Chemical Peel: Safe or Not",
    placeholder: false,
  },
  {
    id: "reel-4",
    title: "Skincare & Haircare (Don't Fall for Scams)",
    topic: "Awareness",
    duration: "Reel",
    reelUrl: "https://www.instagram.com/reel/DgAOZNavixA/",
    coverImage: "/images/reels/skincare-haircare-scams.jpg",
    alt: "Dr. Jansi on Skincare and Haircare Scams",
    placeholder: false,
  },
];
