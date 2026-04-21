# Phase -1: 数据结构全面重设计

## 目标

一次性完成所有数据模型的定义和存储层重构，包括：PC 箱、Nature（性格）、Moves（招式+PP）、Ability（特性）、Held Item（携带物品）。后续 Phase 只需填充数据源和接入逻辑，不再改类型。

## 为什么在 Phase 0 之前做

- 类型是所有 Phase 的基石，一次定型避免多轮迁移
- Phase 0（@pkmn/sim）需要知道最终类型才能正确映射
- Phase 2（战斗引擎）需要 moves/ability/nature/heldItem 全部就位

## 缺失字段盘点

| 字段 | 当前状态 | 游戏用途 |
|------|---------|---------|
| `nature` | 缺失 | 影响种族值计算（+10%/-10%） |
| `moves` | 缺失 | 战斗招式，4 槽位 + PP 追踪 |
| `ability` | 缺失 | 特性，战斗中被动触发 |
| `heldItem` | 缺失 | 携带物品，战斗中生效 |
| `PCBox` | 缺失 | 多精灵管理（party 外的存储） |
| `bag` | 缺失 | 玩家道具背包 |

## 新类型定义

### 1. Nature（性格）— 纯数据，无外部依赖

```typescript
// 受性格影响的属性（HP 不受性格影响）
export type NatureStat = Exclude<StatName, 'hp'>

export type NatureName =
  | 'hardy' | 'lonely' | 'brave' | 'adamant' | 'naughty'
  | 'bold' | 'docile' | 'relaxed' | 'impish' | 'lax'
  | 'timid' | 'hasty' | 'serious' | 'jolly' | 'naive'
  | 'modest' | 'mild' | 'quiet' | 'bashful' | 'rash'
  | 'calm' | 'gentle' | 'sassy' | 'careful' | 'quirky'

export type NatureEffect = {
  plus: NatureStat | null   // null = 中性性格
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
```

### 2. MoveSlot（招式槽位）

```typescript
export type MoveSlot = {
  id: string      // Showdown move ID（如 'flamethrower'）
  pp: number      // 当前剩余 PP
  maxPp: number   // 最大 PP
}

/** 空招式槽位 */
export const EMPTY_MOVE: MoveSlot = { id: '', pp: 0, maxPp: 0 }
```

### 3. Item（道具）

```typescript
// 道具 ID 使用 Showdown 格式字符串（如 'leftovers', 'oranberry'）
// 道具详细数据由 @pkmn/sim 在 Phase 0 提供
export type ItemId = string
```

### 4. Creature v2

```typescript
export type Creature = {
  // ─── 标识 ───
  id: string                          // UUID
  speciesId: SpeciesId
  nickname?: string

  // ─── 基础属性 ───
  gender: Gender
  level: number
  xp: number                          // 当前等级进度 XP
  totalXp: number                     // 累计总 XP
  nature: NatureName                  // NEW: 性格（影响能力值计算）
  isShiny: boolean

  // ─── 能力值 ───
  ev: Record<StatName, number>        // 努力值
  iv: Record<StatName, number>        // 个体值 (0-31)

  // ─── 战斗 ───
  moves: [MoveSlot, MoveSlot, MoveSlot, MoveSlot]  // NEW: 4 招式槽位
  ability: string                     // NEW: Showdown 特性 ID
  heldItem: ItemId | null             // NEW: 携带道具

  // ─── 关系 ───
  friendship: number                  // 亲密度 (0-255)
  hatchedAt: number                   // 获得时间戳
  pokeball: string                    // NEW: 捕获球（默认 'pokeball'，预留）
}
```

### 5. PCBox（电脑箱）

```typescript
export type PCBox = {
  name: string                        // 箱名（默认 "Box 1", "Box 2" ...）
  slots: (string | null)[]            // 固定 30 槽，存 creature ID
}
```

### 6. Bag（背包）— 预留结构

```typescript
export type BagEntry = {
  id: ItemId
  count: number
}

export type Bag = {
  items: BagEntry[]                   // 道具列表（可变长，去重）
}
```

### 7. BuddyData v2

```typescript
export type BuddyData = {
  version: 2                          // was 1
  party: (string | null)[]            // 固定 6 槽
  boxes: PCBox[]                      // NEW: PC 箱（默认 8 箱 × 30 槽）
  creatures: Creature[]               // 主表（所有精灵实例）
  eggs: Egg[]
  dex: DexEntry[]
  bag: Bag                            // NEW: 玩家背包
  stats: {
    totalTurns: number
    consecutiveDays: number
    lastActiveDate: string
    totalEggsObtained: number
    totalEvolutions: number
    battlesWon: number                // NEW
    battlesLost: number               // NEW
  }
}
```

**设计决策**：
- Party 和 Box 只存 `id`，不嵌套对象 → 单一数据源，移动只改引用
- Creature 主表用数组 → JSON 友好，查找 `creatures.find(c => c.id === slotId)`
- 8 箱 × 30 槽 = 240 + 6 party = 246 上限 → 足够 MVP
- `activeCreatureId` 彻底删除 → Party slot 0 即活跃精灵
- Bag 用简单数组（非 Map）→ JSON 友好，查找/去重用函数处理
- `pokeball` 预留字段，MVP 默认 `'pokeball'`，不影响逻辑
- **战后自动恢复**：每场战斗结束后 HP/PP 自动恢复满值，不设计治疗机制，Creature 不存储 currentHp
- **异常状态仅战斗内**：中毒/烧伤/麻痹/冰冻/睡眠/混乱等状态仅存在于 BattleState（Phase 2 定义），不持久化到 Creature
- **状态变化仅战斗内**：能力阶级变化（-6 到 +6）仅存在于 BattleState，战后重置

## 改动清单

### 1. types.ts — 完整类型重写

**文件**: `packages/pokemon/src/types.ts`

- 新增 `NatureName`, `NatureStat`, `NatureEffect`, `NATURES`
- 新增 `MoveSlot`, `EMPTY_MOVE`
- 新增 `ItemId`, `BagEntry`, `Bag`
- 新增 `PCBox`
- `Creature` 扩展：`nature`, `moves`, `ability`, `heldItem`, `pokeball`
- `BuddyData` 重构：`version: 2`, `boxes`, `bag`, 删 `activeCreatureId`, stats 加 battle 字段
- 删除 `BuddyData` 中 `activeCreatureId` 的 `@deprecated` 标注

### 2. 新建 data/nature.ts

**新文件**: `packages/pokemon/src/data/nature.ts`

```typescript
import type { NatureName } from '../types'

export const ALL_NATURE_NAMES: NatureName[] = [ ... 25 个 ... ]

/** 随机分配性格 */
export function randomNature(): NatureName

/** 获取性格效果（用于能力值计算） */
export function getNatureEffect(nature: NatureName): NatureEffect
```

### 3. creature.ts — 生成逻辑更新

**文件**: `packages/pokemon/src/core/creature.ts`

`generateCreature()` 末尾添加：
```typescript
nature: randomNature(),
moves: [EMPTY_MOVE, EMPTY_MOVE, EMPTY_MOVE, EMPTY_MOVE],
ability: '',           // Phase 1 用 @pkmn/sim 填充
heldItem: null,
pokeball: 'pokeball',
```

`calculateStats()` 添加 Nature 修正：
```typescript
// 在现有公式之后，对非 HP 属性应用性格修正
if (stat !== 'hp') {
  const effect = getNatureEffect(creature.nature)
  if (effect.plus === stat) result[stat] = Math.floor(result[stat] * 1.1)
  else if (effect.minus === stat) result[stat] = Math.floor(result[stat] * 0.9)
}
```

### 4. storage.ts — 存储层重写

**文件**: `packages/pokemon/src/core/storage.ts`

#### 4a. 默认数据

```typescript
export function getDefaultBuddyData(): BuddyData {
  return {
    version: 2,
    party: [creature.id, null, null, null, null, null],
    boxes: Array.from({ length: 8 }, (_, i) => ({
      name: `Box ${i + 1}`,
      slots: new Array(30).fill(null),
    })),
    creatures: [creature],
    eggs: [],
    dex: [ ... ],
    bag: { items: [] },
    stats: {
      totalTurns: 0,
      consecutiveDays: 0,
      lastActiveDate: today,
      totalEggsObtained: 0,
      totalEvolutions: 0,
      battlesWon: 0,
      battlesLost: 0,
    },
  }
}
```

#### 4b. 迁移 v1 → v2

`migrateData()` 添加 v1→v2 路径：
- 保留 `party` 数组
- 新增默认 8 箱空 `boxes`
- `creatures` 中不在 party 的精灵放入 Box 1 前几个槽位
- 每个 creature 补全新字段：`nature`（随机）、`moves`（4 个空槽）、`ability: ''`、`heldItem: null`、`pokeball: 'pokeball'`
- 新增 `bag: { items: [] }`
- `stats` 补全 `battlesWon: 0`, `battlesLost: 0`
- 删除 `activeCreatureId`
- `version` → 2

#### 4c. PC 箱操作函数（新增）

```typescript
// 存入 PC 箱（找第一个空槽）
export function depositToBox(data: BuddyData, creatureId: string): { data: BuddyData; deposited: boolean }

// 从 PC 箱取出到 party
export function withdrawFromBox(data: BuddyData, creatureId: string): { data: BuddyData; withdrawn: boolean }

// 在箱间移动
export function moveInBox(data: BuddyData, fromBox: number, fromSlot: number, toBox: number, toSlot: number): BuddyData

// 重命名箱
export function renameBox(data: BuddyData, boxIndex: number, name: string): BuddyData

// 查找精灵所在位置
export function findCreatureLocation(data: BuddyData, creatureId: string):
  | { area: 'party'; slot: number }
  | { area: 'box'; boxIndex: number; slot: number }
  | null

// 释放精灵（从 party/box + creatures 主表移除）
export function releaseCreature(data: BuddyData, creatureId: string): BuddyData

// 统计精灵总数
export function getTotalCreatureCount(data: BuddyData): number

// 获取所有精灵 ID（party + 所有 box 中的）
export function getAllCreatureIds(data: BuddyData): string[]
```

#### 4d. 背包操作函数（新增）

```typescript
// 添加道具到背包
export function addItemToBag(data: BuddyData, itemId: ItemId, count?: number): BuddyData

// 从背包消耗道具
export function removeItemFromBag(data: BuddyData, itemId: ItemId, count?: number): { data: BuddyData; removed: boolean }

// 查询背包中道具数量
export function getItemCount(data: BuddyData, itemId: ItemId): number
```

### 5. 更新现有函数

**文件**: `packages/pokemon/src/core/storage.ts`

- `addToParty()` — 先从 PC 箱中取出（如果在箱内），再放入 party
- `removeFromParty()` — 移除后自动存入 PC 箱第一个空槽
- `setActivePartyMember()` — 无变化（只操作 party 数组）
- `ensurePartyField()` — 迁移辅助，保留
- `migrateFromLegacy()` — 输出 v2 格式

### 6. 更新 egg.ts

**文件**: `packages/pokemon/src/core/egg.ts`

`hatchEgg()` 返回的 creature 自动放入 party 空位或 PC 箱第一个空槽（优先 party）。

### 7. 更新导出

**文件**: `packages/pokemon/src/index.ts`

新增导出：
- `NATURES`, `ALL_NATURE_NAMES` from `./data/nature`
- `EMPTY_MOVE` from `./types`
- PC 箱函数：`depositToBox`, `withdrawFromBox`, `moveInBox`, `renameBox`, `findCreatureLocation`, `releaseCreature`, `getTotalCreatureCount`, `getAllCreatureIds`
- 背包函数：`addItemToBag`, `removeItemFromBag`, `getItemCount`

## 不改的东西

- `SpeciesData` / 物种数据层不变（Phase 0）
- `data/api.ts`, `data/dataCache.ts`, `data/species.ts` 不变（Phase 0 替换）
- `data/evMapping.ts`, `data/evolution.ts`, `data/xpTable.ts`, `data/names.ts` 不变
- UI 组件不变（Phase 3 加 PC 箱 UI）
- `core/evolution.ts` / `core/experience.ts` / `core/effort.ts` 逻辑不变
- `core/creature.ts` 中 `calculateStats()` 需添加 Nature ±10% 修正（其他函数不变）

## 对后续 Phase 的影响

| Phase | 原计划 | 现变化 |
|-------|--------|--------|
| **Phase 0** | 安装 @pkmn/sim，替换 species 数据源 | 不变 |
| **Phase 1** | 加 moves/ability 到 Creature | **简化** → 只需填充 moves/ability 默认值（类型已在 Phase -1 定义） |
| **Phase 2** | 战斗引擎 | 不变，Nature/heldItem 已就位 |
| **Phase 3** | 战斗 UI | 不变 |

## 验证

1. `bun run typecheck` 零错误
2. `bun test packages/pokemon/` 全部通过
3. 旧 buddy-data.json (v1) 加载后自动迁移为 v2：
   - `activeCreatureId` 被移除
   - `boxes` 数组生成（8 箱 × 30 槽）
   - 不在 party 的精灵放入 Box 1
   - 每个 creature 有 `nature`（随机）、`moves`（空）、`ability`（空）、`heldItem`（null）
   - `bag: { items: [] }` 生成
4. 新生成的 creature 带有随机 nature
5. `calculateStats()` 正确应用 Nature ±10%
6. PC 箱操作：存入/取出/移动/释放均正确
7. 背包操作：添加/消耗/查询均正确
8. `bun run dev` → `/buddy` 所有功能正常（pet、dex、egg、switch）
9. 战后 HP/PP 不需要持久化（无 currentHp 字段），验证 BattleState 中状态/阶级变化不影响 Creature 持久化数据
