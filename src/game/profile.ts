import type { Difficulty } from './data'

export type Options = {
  difficulty: Difficulty
  muted: boolean
  music: number
  effects: number
  detail: boolean
  shake: boolean
}

export type MatchRecord = {
  date: number
  hero: number
  won: boolean
  difficulty: Difficulty
  duration: number
  score: number[]
  kills: number
  deaths: number
  assists: number
  level: number
  gold: number
  creeps: number
  turrets: number
  bosses: number
  damage: number
}

export type Profile = {
  name: string
  avatar: number
  xp: number
  wins: number
  games: number
  kills: number
  assists: number
  deaths: number
  bosses: number
  turrets: number
  maxKills: number
  history: MatchRecord[]
}

export const defaultOptions: Options = {
  difficulty: 'Normal', music: 26, effects: 55, muted: false, detail: true, shake: true,
}

export const defaultProfile: Profile = {
  name: 'Pilot_01', avatar: 0, xp: 100, wins: 0, games: 0, kills: 0, assists: 0,
  deaths: 0, bosses: 0, turrets: 0, maxKills: 0, history: [],
}

export const pilotLevel = (profile: Profile) => Math.floor(profile.xp / 300) + 1
export const rewards = (record: MatchRecord) => 40 + (record.won ? 60 : 0) + record.kills * 5 + record.assists * 2

export function recordGame(p: Profile, m: MatchRecord): Profile {
  return {
    ...p, games: p.games + 1, wins: p.wins + Number(m.won), xp: p.xp + rewards(m),
    kills: p.kills + m.kills, assists: p.assists + m.assists, deaths: p.deaths + m.deaths,
    bosses: p.bosses + m.bosses, turrets: p.turrets + m.turrets, maxKills: Math.max(p.maxKills, m.kills),
    history: [m, ...p.history].slice(0, 30),
  }
}

export function achievements(p: Profile) {
  return [
    { name: 'Debut Pilot', text: 'Selesaikan satu pertandingan.', n: p.games, target: 1, icon: 17 },
    { name: 'Juara Arena', text: 'Menangkan pertandingan pertama.', n: p.wins, target: 1, icon: 3 },
    { name: 'Pemburu Baja', text: 'Raih 5 kill dalam satu pertandingan.', n: p.maxKills, target: 5, icon: 10 },
    { name: 'Pembongkar', text: 'Hancurkan 3 turret musuh.', n: p.turrets, target: 3, icon: 7 },
    { name: 'Penakluk Hydra', text: 'Kalahkan boss Hydra bersama tim.', n: p.bosses, target: 1, icon: 12 },
    { name: 'Legenda Robot', text: 'Menangkan 10 pertandingan.', n: p.wins, target: 10, icon: 11 },
  ]
}

export function load<T>(key: string, fallback: T): T {
  try {
    const data = localStorage.getItem(`robot-legends-${key}-1`)
    return data ? { ...fallback, ...JSON.parse(data) } : fallback
  } catch { return fallback }
}

export function save(key: string, data: unknown) {
  try { localStorage.setItem(`robot-legends-${key}-1`, JSON.stringify(data)) } catch { /* Private browser session */ }
}