import titan from '/art/titan.jpg?inline'
import portraits from '/art/portraits.webp?inline'
import abilities from '/art/abilities.webp?inline'
import units from '/art/units.webp?inline'
import floor from '/art/floor.webp?inline'
import grass from '/art/grass.webp?inline'
import icon from '/icon.svg?inline'

// Share the portrait atlas between CSS and Canvas, even when opened from file://.
export const textures = [units, portraits, floor, grass]

export function installArtwork() {
  const theme = document.documentElement.style
  theme.setProperty('--titan-art', `url("${titan}")`)
  theme.setProperty('--portraits', `url("${portraits}")`)
  theme.setProperty('--ability-art', `url("${abilities}")`)
  const favicon = document.createElement('link')
  favicon.rel = 'icon'
  favicon.href = icon
  document.head.append(favicon)
}