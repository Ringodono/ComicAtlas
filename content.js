/*
  ALL EDITABLE CONTENT LIVES HERE.
  Every text has { en, tr }. Replace the placeholders with your real stuff.
  Page-wide labels (titles, buttons) are in the I18N object in script.js.
*/
const CONTENT = {
  contact: {
    email: "kulup.cizgiroman@atlas.edu.tr",
    instagram: "@atlascizgiromanveanimasyon"
  },

  // Colors cycle: yellow, pink, blue, red, green, purple
  members: [
    { name: "Precious",  role: { en: "President",             tr: "Başkan" } },
    { name: "Nehir",     role: { en: "Vice President",        tr: "Başkan Yardımcısı" } },
    { name: "Erin",      role: { en: "Vice President / Tech", tr: "Başkan Yardımcısı / Teknik" } },
    { name: "Elif",      role: { en: "Treasurer",             tr: "Sayman" } },
    { name: "Jubran",    role: { en: "Secretary",             tr: "Sekreter" } },
    { name: "Abdulla",   role: { en: "Sponsors / Socials",    tr: "Sponsorluk / Sosyal Medya" } },
    { name: "Ahmet",     role: { en: "Socials / Design",      tr: "Sosyal Medya / Tasarım" } },
    { name: "Mahboubeh", role: { en: "Socials",               tr: "Sosyal Medya" } },
    { name: "Ali",       role: { en: "Socials",               tr: "Sosyal Medya" } }
  ],

  // Backup schedule, only shown if the database cannot be reached. The real one is edited in the Admin tab.
  // Optional: time ("16:00"), points (shown as "+10 pts"), desc.
  events: [
    { date: "2026-12-04",
      title: { en: "How to Train Your Dragon Screening", tr: "Ejderhanı Nasıl Eğitirsin Gösterimi" },
      place: { en: "Location TBA", tr: "Yer yakında" },
      desc: { en: "Plus a How to Train Your Dragon style drawing workshop.", tr: "Ardından Ejderhanı Nasıl Eğitirsin tarzı çizim atölyesi." } },
    { date: "2026-12-11",
      title: { en: "Pokémon Movie Screening", tr: "Pokémon Film Gösterimi" },
      place: { en: "Location TBA", tr: "Yer yakında" },
      desc: { en: "Plus a Pokémon style drawing workshop.", tr: "Ardından Pokémon tarzı çizim atölyesi." } },
    { date: "2026-12-12",
      title: { en: "Drink, Read & Draw", tr: "İç, Oku & Çiz" },
      place: { en: "Location TBA", tr: "Yer yakında" } },
    { date: "2026-12-18",
      title: { en: "The Nightmare Before Christmas Screening", tr: "Noel Gecesi Kabusu Gösterimi" },
      place: { en: "Location TBA", tr: "Yer yakında" },
      desc: { en: "Plus a Nightmare Before Christmas style drawing workshop.", tr: "Ardından Noel Gecesi Kabusu tarzı çizim atölyesi." } },
    { date: "2026-12-25",
      title: { en: "New Year's Party", tr: "Yılbaşı Partisi" },
      place: { en: "Location TBA", tr: "Yer yakında" } }
  ],

  // type: anime | manga | manhwa | manhua | donghua | comic | book
  reading: [
    { title: "One Piece",        type: "manga",  color: "yellow", note: { en: "Adventure, friendship, a very long journey.", tr: "Macera, dostluk ve çok uzun bir yolculuk." } },
    { title: "Solo Leveling",    type: "manhwa", color: "blue",   note: { en: "Power-up fantasy with stunning art.", tr: "Muhteşem çizimli güçlenme fantezisi." } },
    { title: "Demon Slayer",     type: "anime",  color: "red",    note: { en: "Gorgeous animation, emotional story.", tr: "Harika animasyon, duygusal hikâye." } },
    { title: "Tower of God",     type: "manhwa", color: "pink",   note: { en: "Climb the tower, uncover secrets.", tr: "Kuleye tırman, sırları çöz." } },
    { title: "Mo Dao Zu Shi",    type: "manhua", color: "purple", note: { en: "Mystery, cultivation and rivals.", tr: "Gizem, kültivasyon ve rakipler." } },
    { title: "Spider-Man: Blue", type: "comic",  color: "red",    note: { en: "A classic comic with heart.", tr: "Kalbi olan bir klasik çizgi roman." } },
    { title: "Spy x Family",     type: "manga",  color: "green",  note: { en: "Comedy, spies and a very good dog.", tr: "Komedi, casuslar ve çok iyi bir köpek." } },
    { title: "My Hero Academia", type: "manga",  color: "red",    note: { en: "Heroes, quirks and a kid born without powers.", tr: "Kahramanlar, süper güçler ve güçsüz doğan bir çocuk." } },
    { title: "Omniscient Reader's Viewpoint", type: "manhwa", color: "purple", note: { en: "The only reader of a web novel watches it come true.", tr: "Bir web romanının tek okuru, hikâyenin gerçeğe dönüşünü izler." } },
    { title: "Link Click",       type: "donghua", color: "blue",  note: { en: "Two friends jump into photos to change the past.", tr: "İki arkadaş geçmişi değiştirmek için fotoğrafların içine girer." } },
    { title: "Wind Breaker",     type: "manhwa", color: "green",  note: { en: "Street cycling crews, speed and loyalty.", tr: "Sokak bisiklet ekipleri, hız ve sadakat." } },
    { title: "The Esper's Game", type: "manhwa", color: "pink",   note: { en: "The strongest of the Seven Heroes returns after 17 years to help Korea in an esper battle sport.", tr: "Yedi Kahraman'ın en güçlüsü 17 yıl sonra döner ve esper savaş sporunda zorlanan Kore'ye el uzatır." } },
    { title: "The Hobbit",       type: "book",   color: "yellow", note: { en: "Where a lot of fantasy fans start.", tr: "Birçok fantezi hayranının başlangıcı." } }
  ],

  // Gallery: items without `img` show a placeholder. Optional: ar (e.g. "3/4") and pos (object-position).
  // To use a real image, add  img: "images/art1.jpg"
  gallery: [
    { title: { en: "Anime Quiz winners", tr: "Anime Quiz kazananları" },     by: "Anime Kahoot",    color: "yellow", img: "images/events/kahoot-winners.jpg", ar: "3/4", pos: "50% 30%" },
    { title: { en: "During the Kahoot", tr: "Kahoot sırasında" },           by: "Anime Kahoot",    color: "blue",   img: "images/events/kahoot-playing.jpg" },
    { title: { en: "Vampire & Villager", tr: "Vampir & Köylü" },              by: "Game day",      color: "red",    img: "images/events/vampire-villager-1.jpg" },
    { title: { en: "Friendship arc", tr: "Dostluk arkı" },                     by: "Game day",      color: "purple", img: "images/events/vampire-villager-2.jpg", ar: "3/4" },
    { title: { en: "Send us your art!", tr: "Çizimini bize gönder!" }, by: "Member", color: "pink" },
    { title: { en: "Club mascot (incoming)", tr: "Kulüp maskotu (yolda)" }, by: "Member", color: "green" }
  ],

  // Prizes are to be announced. Add entries like:
  // { icon: "🔖", cost: 20, name: { en: "Custom bookmark", tr: "Özel ayraç" } }
  prizes: []
};
