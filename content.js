/*
  ALL EDITABLE CONTENT LIVES HERE.
  Every text has { en, tr }. Replace the placeholders with your real stuff.
  Page-wide labels (titles, buttons) are in the I18N object in script.js.
*/
const CONTENT = {
  contact: {
    email: "club@example.com",
    instagram: "@yourclub"
  },

  // Colors cycle: yellow, pink, blue, red, green, purple
  members: [
    { name: "Member One",   role: { en: "President",      tr: "Başkan" } },
    { name: "Member Two",   role: { en: "Vice President", tr: "Başkan Yardımcısı" } },
    { name: "Member Three", role: { en: "Art Lead",       tr: "Çizim Sorumlusu" } },
    { name: "Member Four",  role: { en: "Events",         tr: "Etkinlik" } },
    { name: "Member Five",  role: { en: "Social Media",   tr: "Sosyal Medya" } },
    { name: "Member Six",   role: { en: "Reading Club",   tr: "Okuma Kulübü" } }
  ],

  // `code` is what members type/scan once to earn `points`.
  events: [
    { date: "2026-12-05", time: "15:30", points: 10, code: "POW-1205",
      title: { en: "Kickoff Party", tr: "Açılış Partisi" },
      place: { en: "Room TBA", tr: "Oda TBA" },
      desc: { en: "Meet the club, play anime trivia, win the first prizes.", tr: "Kulübü tanı, anime bilgi yarışmasına katıl, ilk ödülleri kazan." } },
    { date: "2026-12-19", time: "15:30", points: 15, code: "ZAP-1219",
      title: { en: "Manga Drawing Workshop", tr: "Manga Çizim Atölyesi" },
      place: { en: "Art Room", tr: "Resim Atölyesi" },
      desc: { en: "Learn faces, expressions and speech bubbles from scratch.", tr: "Yüzleri, ifadeleri ve konuşma balonlarını sıfırdan öğren." } },
    { date: "2026-01-09", time: "16:00", points: 10, code: "BAM-0109",
      title: { en: "Anime Watch Night", tr: "Anime İzleme Gecesi" },
      place: { en: "Hall", tr: "Salon" },
      desc: { en: "Members vote, we watch. Snacks included.", tr: "Üyeler oy verir, birlikte izleriz. Atıştırmalıklar bizden." } },
    { date: "2026-01-23", time: "15:30", points: 20, code: "WOW-0123",
      title: { en: "Manhwa vs Manga Debate", tr: "Manhwa mı Manga mı Tartışması" },
      place: { en: "Room TBA", tr: "Oda TBA" },
      desc: { en: "Pick a side and defend it. Friendly chaos guaranteed.", tr: "Bir taraf seç ve savun. Dostça kaos garanti." } }
  ],

  // type: anime | manga | manhwa | manhua | comic | book
  reading: [
    { title: "One Piece",        type: "manga",  color: "yellow", note: { en: "Adventure, friendship, a very long journey.", tr: "Macera, dostluk ve çok uzun bir yolculuk." } },
    { title: "Solo Leveling",    type: "manhwa", color: "blue",   note: { en: "Power-up fantasy with stunning art.", tr: "Muhteşem çizimli güçlenme fantezisi." } },
    { title: "Demon Slayer",     type: "anime",  color: "red",    note: { en: "Gorgeous animation, emotional story.", tr: "Harika animasyon, duygusal hikâye." } },
    { title: "Tower of God",     type: "manhwa", color: "pink",   note: { en: "Climb the tower, uncover secrets.", tr: "Kuleye tırman, sırları çöz." } },
    { title: "Mo Dao Zu Shi",    type: "manhua", color: "purple", note: { en: "Mystery, cultivation and rivals.", tr: "Gizem, kültivasyon ve rakipler." } },
    { title: "Spider-Man: Blue", type: "comic",  color: "red",    note: { en: "A classic comic with heart.", tr: "Kalbi olan bir klasik çizgi roman." } },
    { title: "Spy x Family",     type: "manga",  color: "green",  note: { en: "Comedy, spies and a very good dog.", tr: "Komedi, casuslar ve çok iyi bir köpek." } },
    { title: "The Hobbit",       type: "book",   color: "yellow", note: { en: "Where a lot of fantasy fans start.", tr: "Birçok fantezi hayranının başlangıcı." } }
  ],

  // Gallery: items without `img` show a placeholder. Optional: ar (e.g. "3/4") and pos (object-position).
  // To use a real image, add  img: "images/art1.jpg"
  gallery: [
    { title: { en: "Anime Quiz winners", tr: "Anime Quiz kazananları" },     by: "Kahoot night",    color: "yellow", img: "images/events/kahoot-winners.jpg", ar: "3/4", pos: "50% 30%" },
    { title: { en: "Kahoot: One Piece round", tr: "Kahoot: One Piece turu" }, by: "Kahoot night",    color: "blue",   img: "images/events/kahoot-playing.jpg" },
    { title: { en: "Vampire & Villager", tr: "Vampir & Köylü" },              by: "Game night",      color: "red",    img: "images/events/vampire-villager-1.jpg" },
    { title: { en: "Night phase", tr: "Gece evresi" },                        by: "Game night",      color: "purple", img: "images/events/vampire-villager-2.jpg", ar: "3/4" },
    { title: { en: "Your art here", tr: "Çiziminiz burada" }, by: "Member", color: "pink" },
    { title: { en: "Club mascot?", tr: "Kulüp maskotu?" },     by: "Member", color: "green" }
  ],

  // Prizes are to be announced. Add entries like:
  // { icon: "🔖", cost: 20, name: { en: "Custom bookmark", tr: "Özel ayraç" } }
  prizes: []
};
