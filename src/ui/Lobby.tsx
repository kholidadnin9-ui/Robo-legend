import { useEffect, useState, type CSSProperties } from 'react'
import { Award, BookOpen, ChartNoAxesColumn, Check, ChevronLeft, CircleHelp, Crosshair, History, Lock, Maximize, Minimize, Pencil, Settings as Cog, Trophy, UserRound, Volume2, VolumeX } from 'lucide-react'
import { clock, heroes, keys, type Mode } from '../game/data'
import { achievements, pilotLevel, type Profile } from '../game/profile'
import { AbilityIcon, BotChoice, CrossedBlades, Guide, IconButton, Panel, Portrait, PrimaryButton, RoleIcon, Settings, SkillArt, type SettingsProps } from './common'
import { Wordmark } from './Wordmark'

const recordTabs = ['Statistik', 'Riwayat', 'Pencapaian']
const recordIcons = [ChartNoAxesColumn, History, Trophy]

function Records({ profile, initial, close }: { profile: Profile; initial: number; close: () => void }) {
  const [tab, setTab] = useState(initial)
  const { wins, games, history, kills, deaths, assists, maxKills, bosses, turrets } = profile
  const stats = [games, wins, `${games ? Math.round(wins / games * 100) : 0}%`, kills, deaths, assists, maxKills, bosses, turrets]
  const Icon = recordIcons[tab]
  return <Panel close={close} title={recordTabs[tab]} icon={<Icon/>} wide className="records">
    <div className="segmented tabs">{recordTabs.map((t,i) => <button key={t} aria-pressed={i === tab} onClick={() => setTab(i)}>{t}</button>)}</div>
    {tab === 0 && <div className="stats-grid">
      {['Pertandingan', 'Kemenangan', 'Rasio menang', 'Kill', 'Tereliminasi', 'Assist', 'Kill terbanyak', 'Boss tim', 'Turret hancur'].map((t,i) => <div key={t}><strong>{stats[i]}</strong>{t}</div>)}
    </div>}
    {tab === 1 && <div className="history-list">
      {!history.length && <div className="empty"><History/><b>Belum ada pertandingan</b><p>Selesaikan pertempuran 5 vs 5 untuk melihat hasilnya di sini.</p></div>}
      {history.map(m => <article key={m.date}>
        <Portrait id={m.hero}/>
        <div><b className={m.won ? 'cyan' : 'red'}>{m.won ? 'Victory' : 'Defeat'}</b><small>{heroes[m.hero].name} &middot; Lv. {m.level}</small></div>
        <div><strong><span className="cyan">{m.score[0]}</span> : <span className="red">{m.score[1]}</span></strong><small>{m.difficulty}</small></div>
        <div><b>{m.kills}/{m.deaths}/{m.assists}</b><small>K / D / A</small></div>
        <div><b>{clock(m.duration)}</b><small>{new Date(m.date).toLocaleDateString('id-ID')}</small></div>
      </article>)}
    </div>}
    {tab === 2 && <div className="achievements">
      {achievements(profile).map(a => <article key={a.name} className={a.n >= a.target ? 'earned' : ''}>
        <AbilityIcon id={a.icon}/><div><b>{a.name}</b><small>{a.text}</small></div>
        {a.n >= a.target ? <Award className="gold"/> : <span><Lock/>{a.n}/{a.target}</span>}
      </article>)}
    </div>}
  </Panel>
}

function EditProfile({ profile, update, close }: { profile: Profile; update: (p: Profile) => void; close: () => void }) {
  const [name, setName] = useState(profile.name)
  const [avatar, setAvatar] = useState(profile.avatar)
  function submit() {
    if (!name.trim()) return
    update({ ...profile, name: name.trim(), avatar }); close()
  }
  return <Panel close={close} title="Profil pilot" icon={<UserRound/>} className="profile-edit">
    <div className="flex items-center justify-between gap-3"><strong>Level {pilotLevel(profile)}</strong><b className="cyan">{profile.xp % 300} / 300 XP</b></div>
    <label>Nama pilot<input maxLength={14} value={name} autoComplete="off" onKeyDown={e => { if (e.key === 'Enter') submit() }} onChange={e => setName(e.target.value)}/></label>
    <div>Avatar</div>
    <div className="avatar-grid">{heroes.map((h,i) => <button key={h.name} aria-label={h.name} aria-pressed={i === avatar} onClick={() => setAvatar(i)}>
      <Portrait id={i}/>{i === avatar && <Check/>}
    </button>)}</div>
    <div className="panel-action"><PrimaryButton onClick={submit} disabled={!name.trim()}><Check/>Simpan</PrimaryButton></div>
  </Panel>
}

function ScreenButton() {
  const [full, setFull] = useState(!!document.fullscreenElement)
  useEffect(() => {
    const onChange = () => setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])
  if (!document.fullscreenEnabled) return null
  return <IconButton label={full ? 'Keluar layar penuh' : 'Layar penuh'} onClick={() => {
    const toggle = full ? document.exitFullscreen() : document.documentElement.requestFullscreen()
    toggle.catch(() => setFull(!!document.fullscreenElement))
  }}>{full ? <Minimize/> : <Maximize/>}</IconButton>
}

function Embers() {
  return <div className="embers" aria-hidden="true">
    {Array.from({length: 36}, (_,i) => <i key={i} style={{
      left: `${(i * 47.583) % 103}%`, bottom: `${(i * 73.62) % 38 - 15}%`,
      animationDelay: `${-((i * .31) % 4.2)}s`, animationDuration: `${3.2 + i % 7 * .46}s`,
      width: `${2 + i % 5 * 2}px`,
    }}/>) }
  </div>
}

export function Lobby({ profile, update, options, change, select }: SettingsProps & {
  profile: Profile; update: (p: Profile) => void; select: (mode: Mode) => void
}) {
  const [dialog, setDialog] = useState<'profile' | 'guide' | 'settings' | number | null>(null)
  const close = () => setDialog(null)
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if (e.key === 'Escape') close()
      if (e.key === 'Enter' && dialog === null && !e.repeat && document.activeElement === document.body) select('battle')
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [dialog, select])

  return <main className="lobby absolute inset-0 isolate overflow-hidden" onContextMenu={e => e.preventDefault()}>
    <div className="backdrop-art"><div className="reactor-glow"/></div>
    <div className="vignette" />
    {options.detail && <Embers/>}
    <div className="lobby-hud absolute inset-0" inert={dialog !== null}>
      <header className="topbar">
        <button className="profile-link" onClick={() => setDialog('profile')} aria-label={`Profil pilot ${profile.name}`}>
          <div className="avatar-frame"><Portrait id={profile.avatar}/></div>
          <div className="profile-meta">
            <div><strong>{profile.name}</strong><Pencil/></div>
            <div><b>Lv. {pilotLevel(profile)}</b><span className="xp-track"><i style={{width:`${profile.xp % 300 / 3}%`}}/></span></div>
          </div>
        </button>
        <div className="top-controls">
          <IconButton onClick={() => change({ muted: !options.muted })} label={options.muted ? 'Aktifkan suara' : 'Senyapkan suara'}>{options.muted ? <VolumeX/> : <Volume2/>}</IconButton>
          <IconButton onClick={() => setDialog('settings')} label="Pengaturan"><Cog/></IconButton>
          <ScreenButton/>
        </div>
      </header>
      <section className="lobby-center">
        <Wordmark/>
        <div className="title-credit">
          <span>created by:</span> <b>widodo guru sd</b>
        </div>
        <div className="start-actions">
          <PrimaryButton onClick={() => select('battle')} className="start-game">
            <CrossedBlades/>Mulai Bermain
          </PrimaryButton>
          <div className="minor-actions">
            <button className="secondary" onClick={() => select('practice')}><Crosshair/>Latihan</button>
            <button className="secondary" onClick={() => setDialog('guide')}><BookOpen/>Panduan</button>
          </div>
        </div>
      </section>
      <footer className="lobby-bottom">
        <nav aria-label="Rekam pertandingan">
          {recordTabs.map((t, i) => { const Icon = recordIcons[i]; return <button key={t} onClick={() => setDialog(i)}><Icon/>{t}</button> })}
        </nav>
        <span className="version">v1.0.0 <i/><i/><i/></span>
      </footer>
    </div>
    {dialog === 'profile' && <EditProfile profile={profile} update={update} close={close}/>}
    {dialog === 'settings' && <Settings options={options} change={change} close={close}/>}
    {dialog === 'guide' && <Guide close={close}/>}
    {typeof dialog === 'number' && <Records profile={profile} initial={dialog} close={close}/>}
  </main>
}

export function HeroSelect({ mode, back, start, options, change, initial }: SettingsProps & {
  mode: Mode; back: () => void; start: (id: number) => void; initial: number
}) {
  const [id, setId] = useState(initial)
  const [ability, setAbility] = useState(0)
  const [guide, showGuide] = useState(false)
  const hero = heroes[id]
  const skill = hero.skills[ability]
  const practice = mode === 'practice'
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') { if (guide) showGuide(false); else back() }
      if (guide) return
      if (e.key === 'Enter' && !e.repeat && document.activeElement === document.body) start(id)
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') setId((id + (e.key === 'ArrowRight' ? 1 : 9)) % 10)
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') setId((id + 5) % 10)
      const n = keys.indexOf(e.key.toUpperCase())
      if (n >= 0) setAbility(n)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [guide, back, start, id])
  return <main className="select-screen absolute inset-0" style={{ '--hero-color': hero.color } as CSSProperties}>
    <div className="select-ui" inert={guide}>
      <header className="select-header flex items-center">
        <IconButton label="Kembali" onClick={back}><ChevronLeft/></IconButton>
        <h1>Pilih Hero</h1><div className="mode-label">{practice ? 'Latihan' : '5 vs 5'} <i/> Bot {options.difficulty}</div>
        <IconButton label="Panduan" onClick={() => showGuide(true)}><CircleHelp/></IconButton>
      </header>
      <div className="select-layout">
        <section className="roster">
          {[0, 1].map(team => <div key={team} className={`team-choices ${team ? 'rivals' : ''}`}>
            <h2>{team ? 'Tim Merah' : 'Tim Biru'}<i/></h2>
            <div className="grid grid-cols-5">
              {heroes.map((h, index) => Math.floor(index/5) === team &&
                <button className="hero-choice" key={index} aria-pressed={index === id} onClick={() => { setId(index); setAbility(0) }}>
                  <div className="hero-thumb"><Portrait id={index}/></div><b>{h.name}</b>
                  {id === index && <span><Check/></span>}
                </button>)}
            </div>
          </div>)}
          <BotChoice value={options.difficulty} choose={difficulty => change({ difficulty })}/>
          {practice && <p className="practice-info">Level 15, 8.000 gold, cooldown singkat. Statistik tidak berubah.</p>}
        </section>
        <section className="chosen-hero">
          <div className="hero-cover" key={id}><Portrait id={id}/></div>
          <div className="hero-info">
            <div className="hero-type"><RoleIcon role={hero.role}/>{hero.role}<i/>{hero.weapon}</div>
            <h2>{hero.name}</h2>
            <div className="ability-select">
              {hero.skills.map((s, i) => <button key={i} title={s.name} aria-label={s.name} aria-pressed={ability === i} onClick={() => setAbility(i)}>
                <SkillArt hero={id} index={i}/><kbd><b>{keys[i]}</b><i>{i === 3 ? 'Ult' : i+1}</i></kbd>
              </button>)}
            </div>
            <div className="skill-desc" key={`${id}-${ability}`}>
              <h3>{skill.name}<span>{skill.cd} dtk &middot; {skill.cost} MP</span></h3>
              <p>{ability === 3 && <b className="gold">Ultimate &middot; </b>}{skill.description}</p>
            </div>
          </div>
        </section>
      </div>
      <div className="select-footer">
        <span>Tim <b className={id < 5 ? 'cyan' : 'red'}>{id < 5 ? 'Biru' : 'Merah'}</b><i/>{practice ? 'Latihan' : '5 vs 5'}</span>
        <PrimaryButton onClick={() => start(id)}><CrossedBlades/>{practice ? 'Mulai Latihan' : 'Masuk Arena'}</PrimaryButton>
      </div>
    </div>
    {guide && <Guide close={() => showGuide(false)}/>}
  </main>
}