import { useState } from 'react'
import { ArrowLeft, BookOpen, Check, ChevronRight, Coins, Flag, Home, ListOrdered, Lock, Pause, Play, RotateCw, Settings2, ShoppingBag, Swords, Timer, X } from 'lucide-react'
import { categories, clock, heroes, items, teamName } from '../game/data'
import { audio } from '../game/audio'
import type { Match } from '../game/match'
import { rewards } from '../game/profile'
import type { Unit } from '../game/unit'
import { AbilityIcon, Guide, Panel, Portrait, PrimaryButton, Settings, type SettingsProps } from './common'

export type Overlay = 'shop' | 'stats' | 'pause' | 'settings' | 'guide' | 'quit' | null

function Shop({ player, close }: { player: Unit; close: () => void }) {
  const [category, setCategory] = useState('Semua')
  const [id, setId] = useState(player.heroId % 5 === 0 ? 3 : player.heroId % 5 === 3 ? 6 : 0)
  const [slot, setSlot] = useState<number | null>(null)
  const [message, setMessage] = useState('')
  const item = items[id]
  const selling = slot !== null
  const owned = player.items.includes(id)
  const price = selling ? Math.floor(item.price * .7) : item.price
  const block = !selling && (owned ? 'Sudah dimiliki' : player.items.length >= 6 ? 'Slot penuh' : player.gold < price ? 'Gold kurang' : '')

  function choose(n: number, slot: number | null = null) {
    setId(n); setSlot(slot); setMessage('')
  }

  function transact() {
    if (block) return
    const success = slot !== null ? player.sell(slot) : player.buy(id)
    if (!success) return
    audio.play('buy')
    setSlot(null)
    setMessage(`${item.name} ${selling ? 'dijual' : 'terpasang'}`)
  }
  return <Panel title="Toko item" icon={<ShoppingBag/>} close={close} className="shop-panel" wide>
    <section className="shop-layout">
      <div className="catalog">
        <div className="segmented">
          {['Semua', ...categories].map(c => <button key={c} aria-pressed={category === c} onClick={() => {
            setCategory(c); choose(c === 'Semua' ? 0 : items.findIndex(i => i.category === c))
          }}>{c}</button>)}
        </div>
        <div className="catalog-list">
          {items.map((v, n) => (category === 'Semua' || category === v.category) && <button key={n} onClick={() => choose(n)} aria-pressed={!selling && id === n}>
            <AbilityIcon id={v.icon}/>
            <div><b>{v.name}</b><span className={player.items.includes(n) ? 'cyan' : 'gold'}>{player.items.includes(n) ? <><Check/>Terpasang</> : <><Coins/>{v.price}</>}</span></div>
          </button>)}
        </div>
      </div>
      <div className="shop-info">
        <div className="shop-gold"><Coins/>{Math.floor(player.gold)} <small>Gold</small></div>
        <AbilityIcon id={item.icon}/><h3>{item.name}</h3><p>{item.text}</p>
        <PrimaryButton onClick={transact} disabled={!!block}>
          {block ? <><Lock/>{block}</> : <>{selling ? 'Jual' : 'Beli'} <Coins/>{price}</>}
        </PrimaryButton>
        <p className="transaction" role="status">{message}</p>
      </div>
    </section>
    <div className="inventory">
      <div><b>Build {player.items.length}/6</b><small>Pilih item untuk dijual</small></div>
      <div className="item-slots">
        {Array.from({length:6},(_,i) => {
          const v = items[player.items[i]]
          return v ? <button key={i} aria-pressed={slot === i} title={`Jual ${v.name}`} onClick={() => choose(player.items[i], i)}><AbilityIcon id={v.icon}/></button>
            : <span key={i}/>
        })}
      </div>
      <div className="gear-values"><span>Serangan <b>{player.attack}</b></span><span>Armor <b>{player.armor}</b></span><span>Daya skill <b>{player.magic}</b></span><span>Gerak <b>{player.speed}</b></span></div>
    </div>
  </Panel>
}

function TeamTable({ game, team, pilot }: { game: Match; team: number; pilot: string }) {
  const list = game.heroes.filter(u => u.team === team)
  const best = list.reduce((m, u) => u.kills*2 + u.assists - u.deaths > m.kills*2 + m.assists - m.deaths ? u : m)
  return <section className={`team-table ${team ? 'rivals' : ''}`}>
    <div className="table-label"><b>Tim {teamName(team)}</b><span>K / D / A</span><span>Gold</span></div>
    {list.map(h => <div key={h.heroId} className={`table-row ${game.player === h ? 'mine' : ''}`}>
      <div className="row-pilot">
        <div><Portrait id={h.heroId}/><small>{h.level}</small></div>
        <div><b>{game.player === h ? pilot : h.name}</b>
          {h === best && (h.kills || h.assists) && game.done ? <span className="gold">MVP</span> : null}
          <div className="table-build">{Array.from({length: 6}, (_,i) => items[h.items[i]] ? <AbilityIcon key={i} id={items[h.items[i]].icon}/> : <i key={i}/>)}</div>
        </div>
      </div>
      <span>{h.kills} / {h.deaths} / {h.assists}</span><span className="gold">{h.income}</span>
    </div>)}
  </section>
}

function Score({ game, pilot }: { game: Match; pilot: string }) {
  return <div className="score-wrap">
    <div className="score-top"><b className="cyan">{game.score[0]}</b><Swords/><b className="red">{game.score[1]}</b><span/><Timer/>{clock(game.time)}<span/>{game.practice ? 'Latihan' : '5 vs 5'} &middot; Bot {game.difficulty}</div>
    <div className="score-table"><TeamTable game={game} team={0} pilot={pilot}/><TeamTable game={game} team={1} pilot={pilot}/></div>
    <div className="player-contribution">
      <span>Damage hero <b>{Math.round(game.player.damage)}</b></span>
      <span>Minion &amp; monster <b>{game.player.creeps}</b></span>
      <span>Turret <b>{game.player.turrets}</b></span>
      <span>Boss tim <b>{game.player.bosses}</b></span>
    </div>
  </div>
}

export function Result({ game, pilot, home, replay }: { game: Match; pilot: string; home: () => void; replay: () => void }) {
  const won = game.winner === game.player.team
  return <section className={`result ${won ? 'victory' : 'defeat'}`} role="dialog" aria-label={won ? 'Victory' : 'Defeat'}>
    <div className="result-glow"/>
    <header>
      <h1><i/>{won ? 'Victory' : 'Defeat'}<i/></h1>
      <p>{game.practice ? 'Latihan selesai' : `${heroes[game.player.heroId].name}  +${rewards(game.record)} XP Pilot`}</p>
    </header>
    <Score game={game} pilot={pilot}/>
    <div className="result-actions">
      <button className="secondary" onClick={home}><Home/>Menu Utama</button>
      <PrimaryButton onClick={replay}><RotateCw/>Main Lagi</PrimaryButton>
    </div>
  </section>
}

type PanelProps = SettingsProps & {
  panel: Overlay; go: (panel: Overlay) => void; game: Match; pilot: string; surrender: () => void
}

export function BattlePanel({ panel, go, game, pilot, surrender, options, change }: PanelProps) {
  const resume = () => go(null)
  const back = () => go('pause')
  if (panel === 'shop') return <Shop player={game.player} close={resume}/>
  if (panel === 'stats') return <Panel title="Statistik pertandingan" wide className="stat-panel" close={resume} icon={<ListOrdered/>}>
    <Score game={game} pilot={pilot}/>
  </Panel>
  if (panel === 'guide') return <Guide close={back} playing/>
  if (panel === 'settings') return <Settings options={options} change={change} close={back} playing/>
  if (panel === 'quit') return <Panel title={game.practice ? 'Akhiri latihan?' : 'Menyerah?'} close={back} icon={<Flag/>} className="quit-panel">
    <p>{game.practice ? 'Latihan ini tidak memengaruhi statistik pilot.' : 'Tim lawan akan menang. Hasil ini tercatat sebagai kekalahan.'}</p>
    <div className="quit-buttons"><button className="secondary" onClick={back}><ArrowLeft/>Kembali</button>
      <button className="secondary danger" onClick={surrender}>{game.practice ? 'Akhiri latihan' : 'Ya, menyerah'}</button>
    </div>
  </Panel>
  if (panel === 'pause') return <Panel title="Jeda" close={resume} icon={<Pause/>} className="pause-panel">
    <div className="pause-state">{game.practice ? 'Latihan' : '5 vs 5'} &middot; Bot {game.difficulty}<span>{clock(game.time)}</span></div>
    <PrimaryButton onClick={resume}><Play fill="currentColor"/>Lanjutkan</PrimaryButton>
    <button className="pause-link" onClick={() => go('settings')}><Settings2/>Pengaturan<ChevronRight/></button>
    <button className="pause-link" onClick={() => go('guide')}><BookOpen/>Panduan<ChevronRight/></button>
    <button className="pause-link red" onClick={() => go('quit')}>{game.practice ? <X/> : <Flag/>}{game.practice ? 'Akhiri latihan' : 'Menyerah'}<ChevronRight/></button>
  </Panel>
  return null
}