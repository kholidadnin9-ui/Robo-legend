import { useState, type CSSProperties, type ReactNode } from 'react'
import { BookOpen, Check, ChevronLeft, Crosshair, Gamepad2, Hammer, Map, Monitor, Music2, Settings2, Shield, Smartphone, Sparkles, Sword, Volume2, X, Zap } from 'lucide-react'
import { difficulties, type Difficulty, type Role } from '../game/data'
import type { Options } from '../game/profile'

export type SettingsProps = { options: Options; change: (patch: Partial<Options>) => void }
export const roles = { Tank: Shield, Fighter: Sword, Assassin: Zap, Mage: Sparkles, Marksman: Crosshair }

export function RoleIcon({ role }: { role: Role }) {
  const Icon = roles[role]
  return <Icon aria-hidden="true"/>
}

export function Portrait({ id, className = '' }: { id: number; className?: string }) {
  return <span aria-hidden="true" className={`portrait ${className}`} style={{ backgroundPosition: `${id % 5 * 25}% ${id >= 5 ? 100 : 0}%` }} />
}

export function AbilityIcon({ id }: { id: number }) {
  return <span aria-hidden="true" className="ability-image" style={{ backgroundPosition: `${(id % 4) * (100 / 3)}% ${Math.floor(id / 4) * 25}%` }} />
}

const rivalArt = [
  [[0,145], [1,145], [13,86], [3,145]],
  [[4,-14], [5,-14], [6,-14], [7,-14]],
  [[8,-135], [9,-135], [14,0], [10,-135]],
  [[12,43], [13,43], [14,43], [3,117]],
  [[16,-146], [17,-146], [18,-146], [19,-146]],
]

export function SkillArt({ hero, index }: { hero: number; index: number }) {
  const [tile, hue] = hero < 5 ? [hero * 4 + index, 0] : rivalArt[hero-5][index]
  return <span aria-hidden="true" className="ability-image" style={{
    '--tint': `${hue}deg`, backgroundPosition: `${(tile % 4) * (100 / 3)}% ${Math.floor(tile / 4) * 25}%`,
  } as CSSProperties}/>
}

export function CrossedBlades() {
  return <svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">
    <path d="M3 2 9 4 24 20 20 24 4 9Zm23 15 3 3-3 3 5 5-3 3-5-5-3 3-3-3ZM29 2l-2 7-8 8-4-5 8-8Zm-17 14 4 4-4 4-4-4Zm-6 1 9 9-3 3-3-3-5 5-3-3 5-5-3-3Z"/>
  </svg>
}

export function PrimaryButton({ children, onClick, className = '', disabled = false }: {
  children: ReactNode; onClick: () => void; className?: string; disabled?: boolean
}) {
  return <button className={`primary ${className}`} disabled={disabled} onClick={onClick}>
    <span className="primary-face"><span className="primary-inner">{children}</span></span>
  </button>
}

export function IconButton({ label, children, onClick, className = '' }: {
  label: string; children: ReactNode; onClick: () => void; className?: string
}) {
  return <button className={`icon-button ${className}`} title={label} aria-label={label} onClick={onClick}>{children}</button>
}

export function Panel({ title, children, close, wide, icon, className = '', back = false }: {
  title: string; children: ReactNode; close: () => void; wide?: boolean; icon?: ReactNode; className?: string; back?: boolean
}) {
  return <div className="veiling" onClick={e => { if (e.target === e.currentTarget) close() }}>
    <section className={`panel ${wide ? 'wide' : ''} ${className}`} role="dialog" aria-modal="true" aria-label={title}>
      <div className="panel-head">
        {icon}<h2>{title}</h2><div />
        <button onClick={close} className="close" aria-label={back ? 'Kembali' : 'Tutup'}>{back ? <ChevronLeft/> : <X/>}</button>
      </div>
      <div className="panel-body">{children}</div>
    </section>
  </div>
}

export function BotChoice({ value, choose }: { value: Difficulty; choose: (d: Difficulty) => void }) {
  return <div className="bot-choice">
    <span>Kesulitan Bot</span>
    <div className="segmented">{difficulties.map((d, i) => <button key={d} aria-pressed={value === d} onClick={() => choose(d)}>
      <span className="level-pips">{[1,2,3].map(t => <i key={t} style={{ opacity: t <= i+1 ? 1 : .25 }}/>)}</span>{d}
    </button>)}</div>
  </div>
}

export function Settings({ options, change, close, playing }: SettingsProps & { close: () => void; playing?: boolean }) {
  return <Panel title="Pengaturan" icon={<Settings2/>} close={close} back={playing} className="settings-panel">
    <div className="setting-rows">
      {!playing && <BotChoice value={options.difficulty} choose={difficulty => change({ difficulty })}/>}
      {(['music', 'effects'] as const).map((key, i) => <label key={key}>
        {i ? <Volume2/> : <Music2/>}<span>{i ? 'Efek suara' : 'Musik latar'}</span>
        <input type="range" min={0} max={100} value={options[key]} aria-label={i ? 'Efek suara' : 'Musik latar'}
          style={{ '--percent': `${options[key]}%` } as CSSProperties}
          onChange={e => change({ [key]: Number(e.target.value), muted: false })}/>
        <b>{options[key]}%</b>
      </label>)}
      {(['muted', 'detail', 'shake'] as const).map((k, i) => <label key={k}>
        {[<Volume2/>, <Sparkles/>, <Gamepad2/>][i]}<span>{['Senyapkan semua', 'Efek visual ekstra', 'Getaran kamera'][i]}</span>
        <button role="switch" aria-checked={options[k]} onClick={() => change({ [k]: !options[k] })} className="switch"><i/></button>
      </label>)}
    </div>
    <div className="panel-action"><PrimaryButton onClick={close}><Check/>Selesai</PrimaryButton></div>
  </Panel>
}

const keyHelp = [
  ['W A S D', 'Bergerak'], ['Klik / Spasi', 'Serangan dasar'], ['Q / E / F', 'Skill 1 / 2 / 3'], ['R', 'Ultimate (Lv. 4)'],
  ['B / G', 'Recall / Regen'], ['I', 'Toko item'], ['Tab', 'Statistik'], ['Esc', 'Jeda / kembali'],
]

export function Guide({ close, playing }: { close: () => void; playing?: boolean }) {
  const [tab, setTab] = useState(0)
  return <Panel title="Panduan" icon={<BookOpen/>} close={close} wide back={playing} className="guide-panel">
    <div className="segmented tabs">{['Kontrol', 'Arena', 'Level & Item'].map((t,i) => <button key={t} aria-pressed={i === tab} onClick={() => setTab(i)}>{t}</button>)}</div>
    {tab === 0 && <div className="guide-grid">
      <section><h3><Monitor/>Desktop</h3>
        {keyHelp.map(([key, name]) => <div key={key} className="key-help"><kbd>{key}</kbd>{name}</div>)}
      </section>
      <section><h3><Smartphone/>Cara bermain</h3>
        <p>Geser joystick kiri untuk bergerak. Tahan tombol pedang atau Spasi untuk terus menyerang musuh terdekat.</p>
        <p>Klik atau ketuk musuh untuk mengejar dan menyerang otomatis. Ketuk tanah atau peta mini untuk berjalan. Bergerak manual untuk membatalkan.</p>
        <p>Ketuk skill untuk membidik otomatis, atau seret ikonnya untuk mengarahkan serangan. Lepaskan untuk menembak. Seret lebih jauh untuk membatalkan.</p>
        <p><b>Regen</b> memulihkan HP dan mana. <b>Recall</b> membawamu ke markas setelah 3 detik tanpa bergerak atau terkena serangan.</p>
      </section>
    </div>}
    {tab === 1 && <div className="guide-copy">
      <h3><Map/>Hancurkan kristal musuh</h3>
      <p>Kamu dan 4 bot melawan 5 bot. Ikuti minion di jalur atas, tengah, atau bawah. Hancurkan turret, lalu serang kristal di markas lawan. Kristal pertama yang hancur menentukan hasil duel.</p>
      <p><b>Lingkaran merah</b> menandai jangkauan turret musuh. Biarkan minion maju dulu. Kembali ke kristal timmu untuk mengisi HP dan mana dengan cepat.</p>
      <p><b>Rumput tinggi</b> menyembunyikanmu dari lawan yang jauh sampai kamu menyerang. Cari monster di hutan untuk mendapatkan gold dan XP tambahan.</p>
      <p><b>Hydra</b> berada di sungai bagian atas. Kalahkan boss ungu ini untuk memberi seluruh tim bonus serangan selama 45 detik.</p>
    </div>}
    {tab === 2 && <div className="guide-copy">
      <h3><Hammer/>Perkuat robotmu</h3>
      <p>Habisi minion, monster, dan hero musuh atau bantu sekutu di dekatmu untuk mengumpulkan XP dan gold. Hero naik level otomatis hingga Lv. 15. Ultimate aktif mulai Lv. 4.</p>
      <p>Ketuk jumlah gold untuk membuka toko. Isi hingga <b>6 slot</b> dengan item Attack untuk serangan, Defense untuk daya tahan, Magic untuk skill, atau Movement untuk mobilitas.</p>
      <p>Sesuaikan build saat bertanding. Pilih item dalam inventaris untuk menjualnya kembali seharga 70%.</p>
      <p>Dalam <b>Latihan</b>, kamu mulai di level maksimum dengan banyak gold dan cooldown pendek. Hasil latihan tidak memengaruhi statistik pilot.</p>
    </div>}
  </Panel>
}