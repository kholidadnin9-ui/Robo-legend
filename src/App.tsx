import { useCallback, useEffect, useState } from 'react'
import { Lobby, HeroSelect } from './ui/Lobby'
import { Battle } from './ui/Battle'
import { audio } from './game/audio'
import type { Mode } from './game/data'
import { defaultOptions, defaultProfile, load, recordGame, save, type MatchRecord, type Options } from './game/profile'

export default function App() {
  const [options, setOptions] = useState(() => load('settings', defaultOptions))
  const [profile, setProfile] = useState(() => load('profile', defaultProfile))
  const [mode, setMode] = useState<Mode | null>(null)
  const [hero, setHero] = useState(0)
  const [playing, setPlaying] = useState(false)
  const finish = useCallback((record: MatchRecord) => setProfile(p => recordGame(p, record)), [])
  const change = (patch: Partial<Options>) => setOptions(old => ({ ...old, ...patch }))

  useEffect(() => { audio.configure(options); save('settings', options) }, [options])
  useEffect(() => { save('profile', profile) }, [profile])
  useEffect(() => {
    function unlock() { audio.unlock() }
    function visibility() { if (document.hidden) audio.suspend() }
    function play(e: MouseEvent) {
      if (e.target instanceof Element && e.target.closest('button') && !e.target.closest('[data-battle]')) audio.play('ui')
    }
    window.addEventListener('pointerdown', unlock, true)
    window.addEventListener('pointerup', unlock, true)
    window.addEventListener('keydown', unlock, true)
    window.addEventListener('click', play, true)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      window.removeEventListener('pointerdown', unlock, true)
      window.removeEventListener('pointerup', unlock, true)
      window.removeEventListener('keydown', unlock, true)
      window.removeEventListener('click', play, true)
      document.removeEventListener('visibilitychange', visibility)
      audio.close()
    }
  }, [])

  function home() { setPlaying(false); setMode(null) }
  if (mode && playing) return <Battle pilot={profile.name} hero={hero} mode={mode} options={options} change={change}
    finish={finish} home={home} replay={() => setPlaying(false)}/>
  if (mode) return <HeroSelect mode={mode} back={home} start={id => { setHero(id); setPlaying(true) }} initial={hero} options={options} change={change}/>
  return <Lobby profile={profile} update={setProfile} select={setMode} options={options} change={change}/>
}
