import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { homedir } from 'node:os'
import type { BuddyData, Creature, ItemId, SpeciesId } from '../types'
import { ALL_SPECIES_IDS, EMPTY_MOVE } from '../types'
import { generateCreature } from './creature'
import { getSpeciesData } from '../data/species'
import { randomNature } from '../data/nature'
import { getDefaultMoveset, getDefaultAbility } from '../data/learnsets'

const BUDDY_DATA_PATH = join(homedir(), '.claude', 'buddy-data.json')
const BUDDY_SPRITES_DIR = join(homedir(), '.claude', 'buddy-sprites')

/**
 * Load buddy data from disk. Returns default data if file doesn't exist.
 * Auto-migrates from v1 to v2.
 */
export function loadBuddyData(): BuddyData {
	if (!existsSync(BUDDY_DATA_PATH)) {
		return getDefaultBuddyData()
	}
	try {
		const raw = readFileSync(BUDDY_DATA_PATH, 'utf-8')
		const data = JSON.parse(raw)
		return migrateData(data)
	} catch {
		return getDefaultBuddyData()
	}
}

/**
 * Save buddy data to disk.
 */
export function saveBuddyData(data: BuddyData): void {
	const dir = join(BUDDY_DATA_PATH, '..')
	if (!existsSync(dir)) {
		mkdirSync(dir, { recursive: true })
	}
	writeFileSync(BUDDY_DATA_PATH, JSON.stringify(data, null, 2))
}

/**
 * Get default buddy data for new users.
 * Randomly assigns one of the three starters.
 */
export function getDefaultBuddyData(): BuddyData {
	const starters: SpeciesId[] = ['bulbasaur', 'charmander', 'squirtle']
	const randomStarter = starters[Math.floor(Math.random() * starters.length)]
	const creature = generateCreature(randomStarter)

	return {
		version: 2,
		party: [creature.id, null, null, null, null, null],
		boxes: createDefaultBoxes(),
		creatures: [creature],
		eggs: [],
		dex: [
			{
				speciesId: randomStarter,
				discoveredAt: Date.now(),
				caughtCount: 1,
				bestLevel: 1,
			},
		],
		bag: { items: [] },
		stats: {
			totalTurns: 0,
			consecutiveDays: 0,
			lastActiveDate: new Date().toISOString().split('T')[0],
			totalEggsObtained: 0,
			totalEvolutions: 0,
			battlesWon: 0,
			battlesLost: 0,
		},
	}
}

/**
 * Create default 8 PC boxes.
 */
function createDefaultBoxes(): BuddyData['boxes'] {
	return Array.from({ length: 8 }, (_, i) => ({
		name: `Box ${i + 1}`,
		slots: new Array(30).fill(null) as (string | null)[],
	}))
}

/**
 * Get the sprites cache directory path.
 */
export function getSpritesDir(): string {
	if (!existsSync(BUDDY_SPRITES_DIR)) {
		mkdirSync(BUDDY_SPRITES_DIR, { recursive: true })
	}
	return BUDDY_SPRITES_DIR
}

/**
 * Migrate from legacy buddy system.
 * Accepts legacy companion data and maps to new Pokémon species.
 * If species cannot be determined, randomly assigns a starter.
 */
export function migrateFromLegacy(
	storedCompanion: { name?: string; personality?: string; seed?: string; hatchedAt?: number; species?: string },
): BuddyData {
	const speciesMap: Record<string, SpeciesId> = {
		duck: 'bulbasaur',
		goose: 'squirtle',
		blob: 'bulbasaur',
		cat: 'charmander',
		dragon: 'pikachu',
		octopus: 'squirtle',
		owl: 'bulbasaur',
		penguin: 'squirtle',
		turtle: 'squirtle',
		snail: 'bulbasaur',
		ghost: 'pikachu',
		axolotl: 'squirtle',
		capybara: 'bulbasaur',
		cactus: 'charmander',
		robot: 'charmander',
		rabbit: 'pikachu',
		mushroom: 'bulbasaur',
		chonk: 'charmander',
	}

	const mapped = storedCompanion.species ? speciesMap[storedCompanion.species] : undefined
	const starters: SpeciesId[] = ['bulbasaur', 'charmander', 'squirtle']
	const speciesId: SpeciesId = mapped ?? starters[Math.floor(Math.random() * starters.length)]!

	const creature = generateCreature(speciesId)
	creature.level = 5
	creature.totalXp = 100
	creature.friendship = 120

	const speciesInfo = getSpeciesData(speciesId)
	if (storedCompanion.name && storedCompanion.name !== speciesInfo.name) {
		creature.nickname = storedCompanion.name
	}

	return {
		version: 2,
		party: [creature.id, null, null, null, null, null],
		boxes: createDefaultBoxes(),
		creatures: [creature],
		eggs: [],
		dex: [
			{
				speciesId,
				discoveredAt: Date.now(),
				caughtCount: 1,
				bestLevel: 5,
			},
		],
		bag: { items: [] },
		stats: {
			totalTurns: 0,
			consecutiveDays: 1,
			lastActiveDate: new Date().toISOString().split('T')[0],
			totalEggsObtained: 0,
			totalEvolutions: 0,
			battlesWon: 0,
			battlesLost: 0,
		},
	}
}

/**
 * Handle data migration between versions.
 * Supports v1 → v2 migration.
 */
function migrateData(data: Record<string, unknown>): BuddyData {
	const version = data.version as number | undefined

	// If already v2, backfill empty moves/ability and return
	if (version === 2) {
		return backfillCreatureData(data as unknown as BuddyData)
	}

	// v1 → v2 migration
	if (version === 1 || version === undefined) {
		return migrateV1ToV2(data as unknown as BuddyDataV1)
	}

	return getDefaultBuddyData()
}

// v1 shape for migration
type BuddyDataV1 = {
	version: 1
	activeCreatureId?: string | null
	party?: (string | null)[]
	creatures: Creature[]
	eggs: BuddyData['eggs']
	dex: BuddyData['dex']
	stats: {
		totalTurns: number
		consecutiveDays: number
		lastActiveDate: string
		totalEggsObtained: number
		totalEvolutions: number
	}
}

/**
 * Migrate v1 data to v2 format.
 */
function migrateV1ToV2(old: BuddyDataV1): BuddyData {
	// Build party (migrate from activeCreatureId if needed)
	let party: (string | null)[] = old.party?.length === 6
		? [...old.party]
		: new Array(6).fill(null)

	// If party was not set, build from activeCreatureId
	if (old.activeCreatureId && party[0] === null) {
		party[0] = old.activeCreatureId
		// Fill remaining slots with other creatures
		let slot = 1
		for (const c of old.creatures) {
			if (c.id === old.activeCreatureId) continue
			if (slot >= 6) break
			if (!party.includes(c.id)) {
				party[slot] = c.id
				slot++
			}
		}
	}

	// Create boxes and deposit non-party creatures
	const boxes = createDefaultBoxes()
	const partyIds = new Set(party.filter((id): id is string => id !== null))
	let boxSlot = 0
	for (const c of old.creatures) {
		if (partyIds.has(c.id)) continue
		// Deposit into Box 1
		if (boxSlot < 30) {
			boxes[0]!.slots[boxSlot] = c.id
			boxSlot++
		}
	}

	// Migrate creatures — add new v2 fields with real data
	const creatures = old.creatures.map((c): Creature => {
		const moves = c.moves ?? [EMPTY_MOVE, EMPTY_MOVE, EMPTY_MOVE, EMPTY_MOVE]
		const hasEmptyMoves = moves.every(m => m.id === '')
		const ability = (c as Record<string, unknown>).ability as string | undefined ?? c.ability

		return {
			...c,
			nature: c.nature ?? randomNature(),
			moves: hasEmptyMoves ? getDefaultMoveset(c.speciesId, c.level) : moves,
			ability: ability || getDefaultAbility(c.speciesId),
			heldItem: (c as Record<string, unknown>).heldItem as string | null | undefined ?? c.heldItem ?? null,
			pokeball: (c as Record<string, unknown>).pokeball as string | undefined ?? c.pokeball ?? 'pokeball',
		}
	})

	return {
		version: 2,
		party,
		boxes,
		creatures,
		eggs: old.eggs,
		dex: old.dex,
		bag: { items: [] },
		stats: {
			totalTurns: old.stats.totalTurns,
			consecutiveDays: old.stats.consecutiveDays,
			lastActiveDate: old.stats.lastActiveDate,
			totalEggsObtained: old.stats.totalEggsObtained,
			totalEvolutions: old.stats.totalEvolutions,
			battlesWon: 0,
			battlesLost: 0,
		},
	}
}

/**
 * Update daily stats (consecutive days, last active date).
 */
export function updateDailyStats(data: BuddyData): BuddyData {
	const today = new Date().toISOString().split('T')[0]
	const lastDate = data.stats.lastActiveDate

	let consecutiveDays = data.stats.consecutiveDays
	if (lastDate !== today) {
		const yesterday = new Date()
		yesterday.setDate(yesterday.getDate() - 1)
		const yesterdayStr = yesterday.toISOString().split('T')[0]

		if (lastDate === yesterdayStr) {
			consecutiveDays++
		} else {
			consecutiveDays = 1
		}
	}

	return {
		...data,
		stats: {
			...data.stats,
			consecutiveDays,
			lastActiveDate: today,
		},
	}
}

/**
 * Increment turn counter.
 */
export function incrementTurns(data: BuddyData): BuddyData {
	return {
		...data,
		stats: {
			...data.stats,
			totalTurns: data.stats.totalTurns + 1,
		},
	}
}

/**
 * Add a creature to the party. Finds first empty slot.
 * If creature is in a PC box, removes it from there first.
 * Returns true if added, false if party is full.
 */
export function addToParty(data: BuddyData, creatureId: string): { data: BuddyData; added: boolean } {
	const party = [...data.party]
	const emptyIdx = party.findIndex(p => p === null)
	if (emptyIdx === -1) {
		return { data, added: false }
	}
	party[emptyIdx] = creatureId

	// Remove from box if present
	let { boxes } = data
	const location = findCreatureLocation(data, creatureId)
	if (location?.area === 'box') {
		const updatedSlots = [...boxes[location.boxIndex]!.slots]
		updatedSlots[location.slot] = null
		boxes = [...boxes]
		boxes[location.boxIndex] = { ...boxes[location.boxIndex]!, slots: updatedSlots }
	}

	return { data: { ...data, party, boxes }, added: true }
}

/**
 * Remove a creature from party by slot index.
 * Automatically deposits to first empty PC box slot.
 */
export function removeFromParty(data: BuddyData, slotIndex: number): BuddyData {
	if (slotIndex < 0 || slotIndex >= 6) return data
	const party = [...data.party]
	const creatureId = party[slotIndex]
	party[slotIndex] = null

	let result: BuddyData = { ...data, party }

	// Deposit to PC box if creature existed
	if (creatureId) {
		const depositResult = depositToBox(result, creatureId)
		result = depositResult.data
	}

	return result
}

/**
 * Swap two party slots by index.
 */
export function swapPartySlots(data: BuddyData, indexA: number, indexB: number): BuddyData {
	const party = [...data.party]
	const a = party[indexA]
	const b = party[indexB]
	party[indexA] = b
	party[indexB] = a
	return { ...data, party }
}

/**
 * Set party[0] to the given creature ID (by swapping if already in party).
 */
export function setActivePartyMember(data: BuddyData, creatureId: string): BuddyData {
	const party = [...data.party]
	const existingIdx = party.findIndex(id => id === creatureId)
	if (existingIdx === 0) return data
	if (existingIdx > 0) {
		party[0] = creatureId
		party[existingIdx] = data.party[0]
	} else {
		party[0] = creatureId
	}
	return { ...data, party }
}

// ─── PC Box Operations ───

/**
 * Deposit a creature into the first empty PC box slot.
 */
export function depositToBox(data: BuddyData, creatureId: string): { data: BuddyData; deposited: boolean } {
	const boxes = data.boxes.map(box => ({ ...box, slots: [...box.slots] }))

	for (let boxIdx = 0; boxIdx < boxes.length; boxIdx++) {
		const box = boxes[boxIdx]!
		const emptySlot = box.slots.findIndex(s => s === null)
		if (emptySlot !== -1) {
			box.slots[emptySlot] = creatureId
			return { data: { ...data, boxes }, deposited: true }
		}
	}

	// All boxes full
	return { data, deposited: false }
}

/**
 * Withdraw a creature from PC box to party.
 */
export function withdrawFromBox(data: BuddyData, creatureId: string): { data: BuddyData; withdrawn: boolean } {
	// Check party has space
	const emptyPartySlot = data.party.findIndex(p => p === null)
	if (emptyPartySlot === -1) {
		return { data, withdrawn: false }
	}

	// Find and remove from box
	const location = findCreatureLocation(data, creatureId)
	if (!location || location.area !== 'box') {
		return { data, withdrawn: false }
	}

	const boxes = data.boxes.map(box => ({ ...box, slots: [...box.slots] }))
	boxes[location.boxIndex]!.slots[location.slot] = null

	const party = [...data.party]
	party[emptyPartySlot] = creatureId

	return { data: { ...data, party, boxes }, withdrawn: true }
}

/**
 * Move a creature between box slots.
 */
export function moveInBox(data: BuddyData, fromBox: number, fromSlot: number, toBox: number, toSlot: number): BuddyData {
	const boxes = data.boxes.map(box => ({ ...box, slots: [...box.slots] }))
	const creatureId = boxes[fromBox]?.slots[fromSlot]
	if (!creatureId) return data

	// If target slot occupied, swap
	const targetId = boxes[toBox]?.slots[toSlot]
	boxes[fromBox]!.slots[fromSlot] = targetId ?? null
	boxes[toBox]!.slots[toSlot] = creatureId

	return { ...data, boxes }
}

/**
 * Rename a PC box.
 */
export function renameBox(data: BuddyData, boxIndex: number, name: string): BuddyData {
	if (boxIndex < 0 || boxIndex >= data.boxes.length) return data
	const boxes = [...data.boxes]
	boxes[boxIndex] = { ...boxes[boxIndex]!, name }
	return { ...data, boxes }
}

/**
 * Find where a creature is located (party or box).
 */
export function findCreatureLocation(data: BuddyData, creatureId: string):
	| { area: 'party'; slot: number }
	| { area: 'box'; boxIndex: number; slot: number }
	| null {
	// Check party
	const partySlot = data.party.indexOf(creatureId)
	if (partySlot !== -1) {
		return { area: 'party', slot: partySlot }
	}

	// Check boxes
	for (let boxIdx = 0; boxIdx < data.boxes.length; boxIdx++) {
		const slotIdx = data.boxes[boxIdx]!.slots.indexOf(creatureId)
		if (slotIdx !== -1) {
			return { area: 'box', boxIndex: boxIdx, slot: slotIdx }
		}
	}

	return null
}

/**
 * Release a creature (remove from party/box + creatures table).
 */
export function releaseCreature(data: BuddyData, creatureId: string): BuddyData {
	// Remove from party
	const party = data.party.map(id => id === creatureId ? null : id)

	// Remove from boxes
	const boxes = data.boxes.map(box => ({
		...box,
		slots: box.slots.map(id => id === creatureId ? null : id),
	}))

	// Remove from creatures table
	const creatures = data.creatures.filter(c => c.id !== creatureId)

	return { ...data, party, boxes, creatures }
}

/**
 * Get total count of creatures (party + boxes).
 */
export function getTotalCreatureCount(data: BuddyData): number {
	return getAllCreatureIds(data).length
}

/**
 * Get all creature IDs (party + all boxes).
 */
export function getAllCreatureIds(data: BuddyData): string[] {
	const ids: string[] = []

	for (const id of data.party) {
		if (id !== null) ids.push(id)
	}

	for (const box of data.boxes) {
		for (const id of box.slots) {
			if (id !== null) ids.push(id)
		}
	}

	return ids
}

// ─── Bag Operations ───

/**
 * Add an item to the bag. Stacks if already present.
 */
export function addItemToBag(data: BuddyData, itemId: ItemId, count = 1): BuddyData {
	const items = [...data.bag.items]
	const existing = items.find(e => e.id === itemId)

	if (existing) {
		existing.count += count
	} else {
		items.push({ id: itemId, count })
	}

	return { ...data, bag: { items } }
}

/**
 * Remove (consume) an item from the bag.
 */
export function removeItemFromBag(data: BuddyData, itemId: ItemId, count = 1): { data: BuddyData; removed: boolean } {
	const items = [...data.bag.items]
	const existing = items.find(e => e.id === itemId)

	if (!existing || existing.count < count) {
		return { data, removed: false }
	}

	existing.count -= count
	const filtered = items.filter(e => e.count > 0)

	return { data: { ...data, bag: { items: filtered } }, removed: true }
}

/**
 * Get count of a specific item in the bag.
 */
export function getItemCount(data: BuddyData, itemId: ItemId): number {
	return data.bag.items.find(e => e.id === itemId)?.count ?? 0
}

/**
 * Backfill empty moves/ability fields in existing v2 data.
 * This handles data migrated from v1 with empty slots that now have real data available.
 */
function backfillCreatureData(data: BuddyData): BuddyData {
	let needsUpdate = false

	const creatures = data.creatures.map((c): Creature => {
		const hasEmptyMoves = c.moves.every(m => m.id === '')
		const hasEmptyAbility = !c.ability

		if (!hasEmptyMoves && !hasEmptyAbility) return c

		needsUpdate = true
		return {
			...c,
			moves: hasEmptyMoves ? getDefaultMoveset(c.speciesId, c.level) : c.moves,
			ability: hasEmptyAbility ? getDefaultAbility(c.speciesId) : c.ability,
		}
	})

	return needsUpdate ? { ...data, creatures } : data
}
