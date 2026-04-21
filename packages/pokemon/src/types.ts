// 6 attributes (mapped to programming scenarios)
export type StatName = 'hp' | 'attack' | 'defense' | 'spAtk' | 'spDef' | 'speed'
export const STAT_NAMES: StatName[] = ['hp', 'attack', 'defense', 'spAtk', 'spDef', 'speed']
export const STAT_LABELS: Record<StatName, string> = {
	hp: 'HP',
	attack: 'ATK',
	defense: 'DEF',
	spAtk: 'SPA',
	spDef: 'SPD',
	speed: 'SPE',
}

// Nature (性格) — affects stat calculation (+10%/-10%, HP unaffected)
export type NatureStat = Exclude<StatName, 'hp'>

export type NatureName =
	| 'hardy' | 'lonely' | 'brave' | 'adamant' | 'naughty'
	| 'bold' | 'docile' | 'relaxed' | 'impish' | 'lax'
	| 'timid' | 'hasty' | 'serious' | 'jolly' | 'naive'
	| 'modest' | 'mild' | 'quiet' | 'bashful' | 'rash'
	| 'calm' | 'gentle' | 'sassy' | 'careful' | 'quirky'

export type NatureEffect = {
	plus: NatureStat | null   // null = neutral nature
	minus: NatureStat | null
}

export const NATURES: Record<NatureName, NatureEffect> = {
	hardy:   { plus: null,      minus: null },
	lonely:  { plus: 'attack',  minus: 'defense' },
	brave:   { plus: 'attack',  minus: 'speed' },
	adamant: { plus: 'attack',  minus: 'spAtk' },
	naughty: { plus: 'attack',  minus: 'spDef' },
	bold:    { plus: 'defense', minus: 'attack' },
	docile:  { plus: null,      minus: null },
	relaxed: { plus: 'defense', minus: 'speed' },
	impish:  { plus: 'defense', minus: 'spAtk' },
	lax:     { plus: 'defense', minus: 'spDef' },
	timid:   { plus: 'speed',   minus: 'attack' },
	hasty:   { plus: 'speed',   minus: 'defense' },
	serious: { plus: null,      minus: null },
	jolly:   { plus: 'speed',   minus: 'spAtk' },
	naive:   { plus: 'speed',   minus: 'spDef' },
	modest:  { plus: 'spAtk',   minus: 'attack' },
	mild:    { plus: 'spAtk',   minus: 'defense' },
	quiet:   { plus: 'spAtk',   minus: 'speed' },
	bashful: { plus: null,      minus: null },
	rash:    { plus: 'spAtk',   minus: 'spDef' },
	calm:    { plus: 'spDef',   minus: 'attack' },
	gentle:  { plus: 'spDef',   minus: 'defense' },
	sassy:   { plus: 'spDef',   minus: 'speed' },
	careful: { plus: 'spDef',   minus: 'spAtk' },
	quirky:  { plus: null,      minus: null },
}

// Move slot (招式槽位)
export type MoveSlot = {
	id: string      // Showdown move ID (e.g. 'flamethrower')
	pp: number      // Current remaining PP
	maxPp: number   // Max PP
}

/** Empty move slot */
export const EMPTY_MOVE: MoveSlot = { id: '', pp: 0, maxPp: 0 }

// Item ID (道具 ID, Showdown format string)
export type ItemId = string

// Bag entry (背包条目)
export type BagEntry = {
	id: ItemId
	count: number
}

// Bag (背包)
export type Bag = {
	items: BagEntry[]
}

// PC Box (电脑箱)
export type PCBox = {
	name: string                        // Box name (default "Box 1", "Box 2" ...)
	slots: (string | null)[]            // Fixed 30 slots, stores creature IDs
}

// Species IDs (MVP 10 species)
export type SpeciesId =
	| 'bulbasaur'
	| 'ivysaur'
	| 'venusaur'
	| 'charmander'
	| 'charmeleon'
	| 'charizard'
	| 'squirtle'
	| 'wartortle'
	| 'blastoise'
	| 'pikachu'

export const ALL_SPECIES_IDS: SpeciesId[] = [
	'bulbasaur',
	'ivysaur',
	'venusaur',
	'charmander',
	'charmeleon',
	'charizard',
	'squirtle',
	'wartortle',
	'blastoise',
	'pikachu',
]

// Gender
export type Gender = 'male' | 'female' | 'genderless'

// Evolution trigger types
export type EvolutionTrigger = 'level_up' | 'item' | 'trade' | 'friendship'

export type EvolutionCondition = {
	trigger: EvolutionTrigger
	level?: number // Level evolution: target level
	minFriendship?: number // Friendship evolution
	item?: string // Item evolution
	into: SpeciesId // Evolves into
}

// Growth rate types (from PokeAPI)
export type GrowthRate = 'slow' | 'medium-slow' | 'medium-fast' | 'fast' | 'erratic' | 'fluctuating'

// Species base data
export type SpeciesData = {
	id: SpeciesId
	name: string // English name
	names: Record<string, string> // Multilingual names { ja, en, zh }
	dexNumber: number // Pokédex number (1-10 MVP)
	genderRate: number // Female probability (0-8, -1 = genderless). femaleChance = genderRate / 8
	baseStats: Record<StatName, number>
	types: [string, string?] // Types (grass/poison, fire, water etc.)
	baseHappiness: number // Base friendship
	growthRate: GrowthRate
	captureRate: number
	personality: string // Default personality description
	evolutionChain?: EvolutionCondition[]
	shinyChance: number // Shiny probability (default 1/4096)
	flavorText?: string // Pokédex description
}

// Instantiated creature (stored in buddy-data.json)
export type Creature = {
	// ─── Identity ───
	id: string                          // UUID
	speciesId: SpeciesId
	nickname?: string                   // User-defined name

	// ─── Basic attributes ───
	gender: Gender
	level: number
	xp: number                          // Current level progress XP
	totalXp: number                     // Total accumulated XP
	nature: NatureName                  // Nature (affects stat calculation)
	isShiny: boolean

	// ─── Stats ───
	ev: Record<StatName, number>        // Effort values
	iv: Record<StatName, number>        // Individual values (0-31)

	// ─── Battle ───
	moves: [MoveSlot, MoveSlot, MoveSlot, MoveSlot]  // 4 move slots
	ability: string                     // Showdown ability ID
	heldItem: ItemId | null             // Held item

	// ─── Relations ───
	friendship: number                  // Friendship (0-255)
	hatchedAt: number                   // Timestamp when obtained
	pokeball: string                    // Caught ball (default 'pokeball')
}

// Egg
export type Egg = {
	id: string
	obtainedAt: number
	stepsRemaining: number // Remaining hatch steps
	totalSteps: number // Original total steps (for progress calc)
	speciesId: SpeciesId // Pre-determined species
}

// Pokédex entry
export type DexEntry = {
	speciesId: SpeciesId
	discoveredAt: number
	caughtCount: number // Number caught
	bestLevel: number // Highest level record
}

// buddy-data.json complete structure
export type BuddyData = {
	version: 2
	party: (string | null)[]            // Always length 6, party[0] = active buddy
	boxes: PCBox[]                      // PC boxes (default 8 boxes × 30 slots)
	creatures: Creature[]               // Master table (all creature instances)
	eggs: Egg[]
	dex: DexEntry[]
	bag: Bag                            // Player bag
	stats: {
		totalTurns: number
		consecutiveDays: number
		lastActiveDate: string          // ISO date
		totalEggsObtained: number
		totalEvolutions: number
		battlesWon: number
		battlesLost: number
	}
}

// Calculated stats result
export type StatsResult = Record<StatName, number>

// Evolution result
export type EvolutionResult = {
	from: SpeciesId
	to: SpeciesId
	newLevel: number
}

// Sprite cache entry
export type SpriteCache = {
	speciesId: SpeciesId
	lines: string[]
	width: number
	height: number
	fetchedAt: number
}

// Animation mode
export type AnimMode =
	| 'idle'
	| 'breathe'
	| 'blink'
	| 'fidget'
	| 'bounce'
	| 'walkLeft'
	| 'walkRight'
	| 'flip'
	| 'excited'
	| 'pet'
