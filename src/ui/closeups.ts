import chapter from '../../content/ch01/chapter.json'

const evidence = new Map(chapter.evidence.flatMap(card => card.asset ? [[card.asset, card] as const] : []))
const safe = chapter.puzzles.find(p => p.type === 'dial-lock')
const cipher = chapter.puzzles.find(p => p.type === 'grid-cipher')

export const projectLog = chapter.evidence.find(card => card.id === 'ev.deleted')

export const getItem = (id: string) => chapter.items.find(item => item.id === id)

export const binderGrid = cipher?.grid

export function getCloseup(asset?: string) {
  if (!asset) return undefined
  const photo = evidence.get('art.photo.front')
  if (asset === 'art.photo.back' && photo) return { title: photo.title, text: photo.upgrades?.[0]?.text }
  if (asset === 'art.safe') return { title: 'Safe', text: safe?.note }
  if (asset === 'art.compass') return chapter.items.find(item => item.asset === asset)
  return evidence.get(asset)
}
