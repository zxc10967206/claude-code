import type { NatureName, NatureEffect } from '../types'
import { NATURES } from '../types'

export const ALL_NATURE_NAMES: NatureName[] = [
	'hardy', 'lonely', 'brave', 'adamant', 'naughty',
	'bold', 'docile', 'relaxed', 'impish', 'lax',
	'timid', 'hasty', 'serious', 'jolly', 'naive',
	'modest', 'mild', 'quiet', 'bashful', 'rash',
	'calm', 'gentle', 'sassy', 'careful', 'quirky',
]

/** Randomly assign a nature */
export function randomNature(): NatureName {
	return ALL_NATURE_NAMES[Math.floor(Math.random() * ALL_NATURE_NAMES.length)]!
}

/** Get nature effect (for stat calculation) */
export function getNatureEffect(nature: NatureName): NatureEffect {
	return NATURES[nature]
}
