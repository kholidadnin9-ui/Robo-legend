export type Team = 0 | 1
export type Difficulty = 'Easy' | 'Normal' | 'Hard'
export type Mode = 'battle' | 'practice'
export type Role = 'Tank' | 'Fighter' | 'Assassin' | 'Mage' | 'Marksman'
export const difficulties: Difficulty[] = ['Easy', 'Normal', 'Hard']
export const colors = ['#36c6ff', '#ff495c', '#ffb34a']
export const keys = ['Q', 'E', 'F', 'R']

export type Skill = {
  name: string
  description: string
  kind: 'blast' | 'dash' | 'beam' | 'shield' | 'haste' | 'spin' | 'cloak'
  cd: number
  cost: number
  power: number
  reach: number
  radius: number
  effect?: 'stun' | 'slow' | 'pull' | 'drain' | 'team' | 'pierce'
}

function skill(name: string, description: string, kind: Skill['kind'], cd: number,
  cost: number, power: number, reach: number, radius: number, effect?: Skill['effect']): Skill {
  return { name, description, kind, cd, cost, power, reach, radius, effect }
}

export type Hero = {
  name: string
  role: Role
  weapon: string
  color: string
  hp: number
  mana: number
  armor: number
  attack: number
  range: number
  speed: number
  delay: number
  skills: Skill[]
}

export const heroes: Hero[] = [
  {
    name: 'TITAN', role: 'Tank', weapon: 'Palu Ion', color: '#43baff',
    hp: 2240, mana: 430, armor: 51, attack: 106, range: 138, speed: 222, delay: .79,
    skills: [
      skill('Hantaman Ion', 'Hantam tanah dengan palu, memperlambat musuh di area benturan.', 'blast', 5, 38, 2.1, 165, 148, 'slow'),
      skill('Perisai Plasma', 'Lindungi diri dengan perisai energi tebal selama 5 detik.', 'shield', 11, 55, 4.6, 0, 0),
      skill('Tinju Roket', 'Terjang ke depan dan buat musuh yang tertabrak terkena stun.', 'dash', 8, 45, 1.7, 260, 98, 'stun'),
      skill('Gempa Reaktor', 'Ledakkan inti reaktor dan beri stun pada semua musuh di sekitar.', 'blast', 23, 100, 4.3, 0, 292, 'stun'),
    ],
  },
  {
    name: 'BLAZE', role: 'Fighter', weapon: 'Pedang Magma', color: '#ff833c',
    hp: 1820, mana: 455, armor: 33, attack: 132, range: 135, speed: 241, delay: .7,
    skills: [
      skill('Tebas Bara', 'Lepas tebasan api menembus musuh dalam satu garis.', 'beam', 4, 36, 1.95, 295, 86),
      skill('Pusaran Api', 'Putar pedang selama 2 detik dan curi HP musuh di sekelilingmu.', 'spin', 10, 55, 2.75, 0, 175, 'drain'),
      skill('Pukulan Lava', 'Melesat dan pukul musuh dengan kekuatan lava, memberi stun.', 'dash', 8, 42, 1.45, 230, 77, 'stun'),
      skill('Meteor Jatuh', 'Hujani area target dengan meteor yang memperlambat gerakan.', 'blast', 22, 110, 4.25, 315, 223, 'slow'),
    ],
  },
  {
    name: 'VOLT', role: 'Assassin', weapon: 'Belati Kembar', color: '#ffe245',
    hp: 1380, mana: 425, armor: 23, attack: 138, range: 113, speed: 287, delay: .6,
    skills: [
      skill('Belati Arus', 'Lempar belati listrik yang memperlambat sebaris musuh.', 'beam', 4, 32, 1.7, 380, 51, 'slow'),
      skill('Kilat', 'Berpindah dengan cepat sambil melukai musuh yang dilewati.', 'dash', 6, 40, 1.55, 340, 75),
      skill('Pedang Ganda', 'Tingkatkan kecepatan bergerak dan menyerang selama 5 detik.', 'haste', 11, 50, 0, 0, 0),
      skill('Petir Langit', 'Sambar area kecil dengan petir yang menembus pertahanan.', 'blast', 21, 100, 4, 380, 133, 'pierce'),
    ],
  },
  {
    name: 'CYBER-X', role: 'Mage', weapon: 'Orb Quantum', color: '#bb77ff',
    hp: 1350, mana: 685, armor: 18, attack: 121, range: 324, speed: 228, delay: .84,
    skills: [
      skill('Orb Plasma', 'Ledakkan bola plasma pada target, melukai musuh di sekitarnya.', 'blast', 4, 44, 2.25, 440, 138),
      skill('Lubang Hitam', 'Tarik musuh ke titik pusat pusaran dan perlambat mereka.', 'blast', 9, 68, 1.55, 390, 205, 'pull'),
      skill('Kubah Energi', 'Beri perisai pada diri dan hero sekutu terdekat selama 5 detik.', 'shield', 12, 64, 2.35, 0, 320, 'team'),
      skill('Meriam Quantum', 'Tembakkan sinar plasma lebar yang menembus pertahanan.', 'beam', 25, 132, 4.65, 655, 112, 'pierce'),
    ],
  },
  {
    name: 'AEGIS', role: 'Marksman', weapon: 'Senapan Foton', color: '#53ffe1',
    hp: 1410, mana: 485, armor: 21, attack: 129, range: 365, speed: 234, delay: .68,
    skills: [
      skill('Laser Foton', 'Tembak laser presisi yang menembus armor di jalurnya.', 'beam', 5, 40, 1.85, 530, 53, 'pierce'),
      skill('Bidik Cepat', 'Percepat serangan dan pergerakan selama 5 detik.', 'haste', 11, 55, 0, 0, 0),
      skill('Rudal Pelacak', 'Ledakkan rudal dan perlambat musuh di area target.', 'blast', 8, 50, 1.8, 430, 137, 'slow'),
      skill('Hujan Artileri', 'Panggil serangan udara ke area luas dari jarak sangat jauh.', 'blast', 24, 115, 3.95, 595, 210),
    ],
  },
  {
    name: 'DESTROYER', role: 'Tank', weapon: 'Kapak Neutron', color: '#ff4751',
    hp: 2180, mana: 420, armor: 48, attack: 112, range: 143, speed: 220, delay: .8,
    skills: [
      skill('Belah Baja', 'Tebas area depan dengan kapak dan pulihkan sebagian HP.', 'blast', 5, 38, 2, 138, 151, 'drain'),
      skill('Baja Hitam', 'Aktifkan lapisan pelindung neutron selama 5 detik.', 'shield', 10, 55, 4.55, 0, 0),
      skill('Magnet Inti', 'Tarik dan perlambat semua lawan di sekitarmu.', 'blast', 8, 48, 1.35, 0, 263, 'pull'),
      skill('Ledakan Nuklir', 'Picu ledakan nuklir di depan yang memberi stun area.', 'blast', 24, 105, 4.2, 160, 252, 'stun'),
    ],
  },
  {
    name: 'INFERNO', role: 'Fighter', weapon: 'Pedang Neraka', color: '#ff5726',
    hp: 1840, mana: 455, armor: 34, attack: 136, range: 132, speed: 236, delay: .725,
    skills: [
      skill('Sayat Api', 'Tebas sebaris musuh dengan pedang yang menembus armor.', 'beam', 5, 37, 1.9, 278, 83, 'pierce'),
      skill('Lingkar Bara', 'Perlambat musuh di sekitarmu dengan pusaran magma 2 detik.', 'spin', 9, 54, 2.8, 0, 188, 'slow'),
      skill('Serbu Merah', 'Terjang musuh dan serap sebagian HP mereka.', 'dash', 7, 42, 1.55, 250, 88, 'drain'),
      skill('Kiamat Surya', 'Lepaskan gelombang panas yang memberi stun sepanjang jalur.', 'beam', 23, 111, 4.1, 370, 161, 'stun'),
    ],
  },
  {
    name: 'SHADOW', role: 'Assassin', weapon: 'Katana Bayangan', color: '#bd78ff',
    hp: 1390, mana: 440, armor: 24, attack: 134, range: 115, speed: 281, delay: .59,
    skills: [
      skill('Bilah Gelap', 'Serang jalur lurus dan serap sebagian HP lawan.', 'beam', 4, 32, 1.66, 333, 65, 'drain'),
      skill('Langkah Hantu', 'Terjang melintasi bayangan dan perlambat musuh.', 'dash', 7, 40, 1.65, 318, 75, 'slow'),
      skill('Kamuflase', 'Menghilang dan bergerak cepat selama 4 detik atau hingga menyerang.', 'cloak', 12, 48, 0, 0, 0),
      skill('Eksekusi Malam', 'Tebas semua musuh di lintasan panjang dengan serangan telak.', 'dash', 22, 102, 4.25, 398, 106, 'pierce'),
    ],
  },
  {
    name: 'PHANTOM', role: 'Mage', weapon: 'Bola Spektrum', color: '#ff66db',
    hp: 1360, mana: 665, armor: 17, attack: 124, range: 318, speed: 227, delay: .85,
    skills: [
      skill('Roh Plasma', 'Ledakkan energi pada musuh dan serap sebagian HP.', 'blast', 4, 46, 2.02, 420, 135, 'drain'),
      skill('Penjara Dimensi', 'Buka portal yang memberi stun di area target.', 'blast', 9, 69, 1.65, 384, 166, 'stun'),
      skill('Fase Astral', 'Percepat gerak dan serangan diri serta hero sekutu terdekat.', 'haste', 14, 64, 0, 0, 320, 'team'),
      skill('Supernova', 'Picu ledakan bintang yang menarik lawan ke dalam pusaran.', 'blast', 25, 135, 4.55, 497, 205, 'pull'),
    ],
  },
  {
    name: 'RAVAGER', role: 'Marksman', weapon: 'Pelontar Rudal', color: '#ffad48',
    hp: 1450, mana: 475, armor: 22, attack: 134, range: 357, speed: 231, delay: .72,
    skills: [
      skill('Meriam Berat', 'Tembakkan peluru peledak ke area kecil di sekitar target.', 'blast', 5, 41, 2, 460, 130),
      skill('Radar Tempur', 'Aktifkan pertahanan radar selama 5 detik.', 'shield', 12, 52, 2.6, 0, 0),
      skill('Torpedo', 'Hujani jalur lurus dengan roket yang memperlambat.', 'beam', 8, 47, 1.8, 470, 68, 'slow'),
      skill('Badai Roket', 'Luncurkan rentetan roket yang memberi stun di area besar.', 'blast', 24, 119, 3.9, 547, 191, 'stun'),
    ],
  },
]

export const categories = ['Attack', 'Defense', 'Magic', 'Movement'] as const
export type Item = {
  name: string
  category: typeof categories[number]
  text: string
  price: number
  icon: number
  attack?: number
  armor?: number
  hp?: number
  mana?: number
  magic?: number
  speed?: number
  rate?: number
  leech?: number
  cd?: number
}

export const items: Item[] = [
  { name: 'Bilah Ion', category: 'Attack', text: '+26 Serangan', price: 300, icon: 8, attack: 26 },
  { name: 'Pedang Kembar', category: 'Attack', text: '+32 Serangan, +24% kecepatan serang', price: 720, icon: 10, attack: 32, rate: .24 },
  { name: 'Sabit Vampir', category: 'Attack', text: '+45 Serangan, 14% curi HP dari serangan dasar', price: 920, icon: 4, attack: 45, leech: .14 },
  { name: 'Pelat Baja', category: 'Defense', text: '+320 HP, +8 Armor', price: 380, icon: 2, hp: 320, armor: 8 },
  { name: 'Benteng Biru', category: 'Defense', text: '+460 HP, +32 Armor', price: 740, icon: 1, hp: 460, armor: 32 },
  { name: 'Jantung Titan', category: 'Defense', text: '+780 HP, +20 Serangan', price: 940, icon: 0, hp: 780, attack: 20 },
  { name: 'Orb Ungu', category: 'Magic', text: '+35 Daya skill, +140 Mana', price: 360, icon: 12, magic: 35, mana: 140 },
  { name: 'Mesin Waktu', category: 'Magic', text: '+55 Daya skill, -15% cooldown', price: 730, icon: 13, magic: 55, cd: .15 },
  { name: 'Inti Kosmik', category: 'Magic', text: '+90 Daya skill, +210 Mana', price: 950, icon: 15, magic: 90, mana: 210 },
  { name: 'Jet Kilat', category: 'Movement', text: '+42 Kecepatan gerak', price: 320, icon: 9, speed: 42 },
  { name: 'Roda Plasma', category: 'Movement', text: '+48 Gerak, +22% kecepatan serang', price: 620, icon: 18, speed: 48, rate: .22 },
  { name: 'Turbin Baja', category: 'Movement', text: '+60 Gerak, +26 Armor', price: 720, icon: 19, speed: 60, armor: 26 },
]

export const clock = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`
export const xpFor = (level: number) => 94 + level * 17
export const teamName = (team: number) => team === 0 ? 'Biru' : 'Merah'