import { Dex } from '@pkmn/sim'
import type { SpeciesId, MoveSlot } from '../types'
import { EMPTY_MOVE } from '../types'

// Default movesets for MVP species at common starting levels.
// Level-up move data sourced from Bulbapedia/Serebii for Gen 9.
const DEFAULT_MOVESETS: Record<SpeciesId, { move: string; level: number }[]> = {
	bulbasaur: [
		{ move: 'tackle', level: 1 },
		{ move: 'growl', level: 1 },
		{ move: 'vinewhip', level: 9 },
		{ move: 'growth', level: 12 },
	],
	ivysaur: [
		{ move: 'tackle', level: 1 },
		{ move: 'growl', level: 1 },
		{ move: 'vinewhip', level: 1 },
		{ move: 'growth', level: 12 },
	],
	venusaur: [
		{ move: 'tackle', level: 1 },
		{ move: 'growl', level: 1 },
		{ move: 'vinewhip', level: 1 },
		{ move: 'growth', level: 1 },
	],
	charmander: [
		{ move: 'scratch', level: 1 },
		{ move: 'growl', level: 1 },
		{ move: 'ember', level: 4 },
		{ move: 'smokescreen', level: 8 },
	],
	charmeleon: [
		{ move: 'scratch', level: 1 },
		{ move: 'growl', level: 1 },
		{ move: 'ember', level: 1 },
		{ move: 'smokescreen', level: 1 },
	],
	charizard: [
		{ move: 'scratch', level: 1 },
		{ move: 'growl', level: 1 },
		{ move: 'ember', level: 1 },
		{ move: 'smokescreen', level: 1 },
	],
	squirtle: [
		{ move: 'tackle', level: 1 },
		{ move: 'tailwhip', level: 1 },
		{ move: 'watergun', level: 4 },
		{ move: 'withdraw', level: 7 },
	],
	wartortle: [
		{ move: 'tackle', level: 1 },
		{ move: 'tailwhip', level: 1 },
		{ move: 'watergun', level: 1 },
		{ move: 'withdraw', level: 1 },
	],
	blastoise: [
		{ move: 'tackle', level: 1 },
		{ move: 'tailwhip', level: 1 },
		{ move: 'watergun', level: 1 },
		{ move: 'withdraw', level: 1 },
	],
	pikachu: [
		{ move: 'thundershock', level: 1 },
		{ move: 'growl', level: 1 },
		{ move: 'thunderwave', level: 4 },
		{ move: 'quickattack', level: 8 },
	],
}

/**
 * Get default moveset for a species at a given level.
 * Picks the 4 highest-level moves available at or below the creature's level.
 */
export function getDefaultMoveset(speciesId: SpeciesId, level: number): [MoveSlot, MoveSlot, MoveSlot, MoveSlot] {
	const moveList = DEFAULT_MOVESETS[speciesId]
	if (!moveList) return [EMPTY_MOVE, EMPTY_MOVE, EMPTY_MOVE, EMPTY_MOVE]

	// Filter moves available at current level, take last 4 (highest level)
	const available = moveList
		.filter(m => m.level <= level)
		.slice(-4)

	// Build MoveSlot array, padding with EMPTY_MOVE
	const slots: MoveSlot[] = available.map(m => {
		const dexMove = Dex.moves.get(m.move)
		return {
			id: m.move,
			pp: dexMove?.pp ?? 10,
			maxPp: dexMove?.pp ?? 10,
		}
	})

	// Pad to 4 slots
	while (slots.length < 4) slots.push(EMPTY_MOVE)

	return slots as [MoveSlot, MoveSlot, MoveSlot, MoveSlot]
}

/**
 * Get the default ability for a species (first non-hidden ability).
 */
export function getDefaultAbility(speciesId: SpeciesId): string {
	const species = Dex.species.get(speciesId)
	return species?.abilities?.['0']?.toLowerCase() ?? ''
}
