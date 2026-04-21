# Phase 2: 战斗引擎 — @pkmn/sim 封装

## 目标

封装 @pkmn/sim 的 Battle 类，暴露简洁的 turn-based API。纯逻辑层，不涉及 UI。

## 前置

- Phase -1 完成（Creature 含 moves/ability/nature/heldItem 字段 + PC Box 存储模型）
- Phase 0 完成
- Phase 1 完成

## 战斗设计原则

- **战后自动恢复**：每场战斗结束后，参战精灵 HP/PP 自动恢复满值。Creature 不存储 currentHp。
- **不可逃跑**：野生战斗不允许逃跑（Run），必须打到一方倒下。
- **状态不持久化**：异常状态、能力阶级变化仅存在于战斗内 BattleState，战后重置。
- **支持换人**：战斗中可以切换 party 中的其他精灵（消耗一个回合）。
- **支持特性触发**：@pkmn/sim 内置处理大部分特性（如 Blaze、Overgrow、Torrent）。
- **支持携带物品**：@pkmn/sim 内置处理物品效果（如剩饭、专爱围巾）。
- **支持战斗中使用背包道具**：如伤药恢复 HP（消耗一个回合）。

## 新文件

```
packages/pokemon/src/battle/
├── bridge.ts     # Creature ↔ Showdown 格式转换
├── types.ts      # BattleState, BattleEvent, BattleResult
├── engine.ts     # 战斗创建、回合执行、奖励计算
├── ai.ts         # AI 决策
└── index.ts      # 导出
```

## 改动清单

### 1. battle/types.ts — 战斗类型

> **与 Phase -1 类型的关系**：`MoveSlot`（Creature 存储格式，含 id/pp/maxPp）是战斗内 `MoveOption` 的数据源。`MoveOption` 在 `MoveSlot` 基础上补充了 `name`（显示名）、`type`（属性）、`disabled`（是否可选），由 `engine.ts` 创建战斗时从 @pkmn/sim Dex 查询填充。

```typescript
/** 异常状态 — 仅战斗内，不持久化到 Creature */
export type StatusCondition = 'poison' | 'bad_poison' | 'burn' | 'paralysis' | 'freeze' | 'sleep' | 'none'

/** 能力阶级变化 — 仅战斗内 */
export type StatStage = Record<StatName, number>  // -6 到 +6

/** 战斗中精灵快照 */
export type BattlePokemon = {
  id: string                      // creature ID
  speciesId: string
  name: string
  level: number
  hp: number                      // 战斗中当前 HP
  maxHp: number
  types: string[]                 // 属性（如 ['Fire', 'Flying']）
  moves: MoveOption[]             // 可用招式
  ability: string                 // 特性 ID
  heldItem: string | null         // 携带物品
  status: StatusCondition         // 异常状态
  statStages: StatStage           // 能力阶级
}

/** 玩家选择动作 */
export type PlayerAction =
  | { type: 'move'; moveIndex: number }
  | { type: 'switch'; creatureId: string }
  | { type: 'item'; itemId: string }

export type BattleEvent =
  | { type: 'move'; side: 'player' | 'opponent'; move: string; user: string }
  | { type: 'damage'; side: 'player' | 'opponent'; amount: number; percentage: number }
  | { type: 'heal'; side: 'player' | 'opponent'; amount: number; percentage: number }
  | { type: 'faint'; side: 'player' | 'opponent'; speciesId: string }
  | { type: 'switch'; side: 'player' | 'opponent'; speciesId: string; name: string }
  | { type: 'effectiveness'; multiplier: number }
  | { type: 'crit' }
  | { type: 'miss' }
  | { type: 'status'; side: 'player' | 'opponent'; status: StatusCondition }
  | { type: 'statChange'; side: 'player' | 'opponent'; stat: string; stages: number }
  | { type: 'ability'; side: 'player' | 'opponent'; ability: string }
  | { type: 'item'; side: 'player' | 'opponent'; item: string }
  | { type: 'fail'; reason: string }
  | { type: 'turn'; number: number }

export type BattleResult = {
  winner: 'player' | 'opponent'
  turns: number
  xpGained: number
  evGained: Record<string, number>
  /** 参战精灵 ID 列表（用于 EV 分配给所有参战精灵） */
  participantIds: string[]
}

export type MoveOption = {
  id: string; name: string; type: string
  pp: number; maxPp: number; disabled: boolean
}

export type BattleState = {
  player: BattlePokemon             // 当前场上精灵
  playerParty: BattlePokemon[]      // 玩家队伍（含场上）
  opponent: BattlePokemon           // 对手（野生，只有一只）
  turn: number
  events: BattleEvent[]
  finished: boolean
  result?: BattleResult
  /** 可用背包道具（仅战斗用类型，如 potion） */
  usableItems: { id: string; name: string; count: number }[]
}
```

### 2. battle/bridge.ts — 数据桥接

- `creatureToBattlePokemon(creature)` → BattlePokemon（HP 满值，状态 none，阶级全 0）
- `creatureToSet(creature)` → Showdown Pokemon Set（用于 @pkmn/sim）
- `generateWildPokemon(speciesId, level)` → 野生对手 BattlePokemon
- `generateWildSet(speciesId, level)` → 野生对手 Showdown Set
- IV/EV 字段名映射: `spAtk→spa`, `spDef→spd`, `speed→spe`
- 从 @pkmn/sim Dex 获取招式详情填充 MoveOption

### 3. battle/engine.ts — 核心引擎

```typescript
/** 创建战斗 */
export function createBattle(
  partyCreatures: Creature[],   // 玩家 party（1-6 只）
  opponentSpeciesId: string,
  opponentLevel: number,
  bagItems?: BagEntry[]         // 背包中可用于战斗的道具
): BattleState

/** 执行一个回合 */
export function executeTurn(state: BattleState, action: PlayerAction): BattleState

/** 计算战斗奖励 */
export function calculateBattleRewards(
  opponentSpeciesId: string,
  opponentLevel: number
): { xp: number; ev: Record<string, number> }
```

使用 `@pkmn/sim` 的 `BattleStreams` API：
- 格式: `gen9customgame`
- 对手用内置 `RandomPlayerAI`
- 解析 Showdown 协议转为 BattleEvent

**核心机制（由 @pkmn/sim 内置处理）**：
- 属性克制倍率计算
- 能力阶级变化（-6 到 +6）及其对实际能力值的影响
- 异常状态效果（烧伤减半物攻、麻痹减速并可能无法行动等）
- 特性触发（如 Blaze 在 HP<1/3 时增强同属性招式）
- 携带物品效果（如剩饭每回合恢复 1/16 HP）
- STAB（属性一致加成 ×1.5）
- 暴击（×1.5）
- 招式副作用（自身能力变化、对方能力变化、异常状态附加等）

**换人机制**：
- PlayerAction `{ type: 'switch', creatureId }` 消耗一个回合
- 换人时不触发对手招式（按原作：换人优先级 +6，但对手正常出招）
- 换上的精灵 HP 为其战斗快照中的当前值（非满值，除非首次上场）
- 被击倒后强制换人，不消耗回合

**道具使用**：
- PlayerAction `{ type: 'item', itemId }` 消耗一个回合
- 从 `usableItems` 中扣除使用数量
- @pkmn/sim 处理道具效果（恢复 HP、治愈异常状态等）
- 战斗结束后从 Bag 中扣除消耗的道具

### 4. battle/settlement.ts — 战斗结算逻辑

```typescript
/** 战斗结算 — 处理 XP/EV/招式学习/进化/背包扣减 */
export function settleBattle(
  data: BuddyData,
  battleState: BattleState
): {
  data: BuddyData
  /** 需要学习的招式列表（每只精灵可能学多个） */
  learnableMoves: { creatureId: string; moveId: string; moveName: string }[]
  /** 需要进化的精灵列表 */
  pendingEvolutions: { creatureId: string; from: SpeciesId; to: SpeciesId }[]
}
```

结算流程（纯逻辑，不含 UI）：
1. 从 `battleState.result` 获取 winner/XP/EV/participantIds
2. XP 分配给所有参战精灵 → `awardXP()`（已有）
3. EV 分配给所有参战精灵 → `awardEV()`（已有）
4. 检查升级 → `recalculateLevel()`（已有）
5. 检查升级后可学新招式 → 返回 `learnableMoves` 列表（由 Phase 3 UI 让玩家选择）
6. 检查进化条件 → 返回 `pendingEvolutions`（由 Phase 3 UI 触发动画）
7. 扣除战斗中消耗的背包道具（从 `battleState.events` 中统计 item 使用）
8. 更新 `battlesWon` / `battlesLost` 统计
9. **返回更新后的 BuddyData**（调用方负责 saveBuddyData）

```typescript
/** 应用招式学习结果（Phase 3 UI 决策后调用） */
export function applyMoveLearn(
  data: BuddyData,
  creatureId: string,
  newMoveId: string,
  replaceIndex: number
): BuddyData

/** 应用进化结果（Phase 3 UI 动画后调用） */
export function applyEvolution(
  data: BuddyData,
  creatureId: string
): BuddyData
```

**注意**：战后 HP/PP 自动恢复满值 — Creature 不存 currentHp，下次战斗从 `calculateStats()` 获取满值。

### 5. battle/ai.ts — AI 决策

初期直接用 `RandomPlayerAI`。后续可选增加：
- 属性克制优先
- STAB 优先
- 随机因素防可预测
- 智能换人（如果对手属性不利）

### 6. 测试

**新文件**: `packages/pokemon/src/__tests__/battle.test.ts`

- 创建战斗：验证 BattleState 初始化，HP 满值，状态 none，阶级全 0
- 执行招式回合：验证 HP 更新、事件生成、阶级变化
- 异常状态：验证状态附加/恢复事件
- 换人：验证 PlayerAction switch 正确替换场上精灵
- 道具使用：验证 HP 恢复、背包扣减
- 特性触发：验证 ability 事件生成
- 物品效果：验证 heldItem 生效（如剩饭恢复）
- 击倒判定：faint → 强制换人或 finished
- 战斗结束：winner → result → XP/EV 计算
- XP 计算：基于对手物种和等级
- 结算：验证 settleBattle 返回正确的 learnableMoves 和 pendingEvolutions
- 招式学习：验证 applyMoveLearn 正确替换招式
- 进化：验证 applyEvolution 正确更新物种

## 不改的东西

- 不改 UI
- 不改命令
- BattleState 纯内存，战后 HP/PP/状态/阶级全部重置
- Creature 类型不改（无 currentHp 字段）

## 验证

1. `bun test packages/pokemon/src/__tests__/battle.test.ts` 通过
2. 可以在 Node REPL 中：
   - 创建战斗（多精灵 party）
   - 选择招式 → 伤害 + 事件
   - 换人 → 正确切换 + 对手出招
   - 使用道具 → HP 恢复 + 背包扣减
   - 特性/物品 → 事件生成
   - 击倒 → 结束 → XP/EV 奖励
3. 战后 BattleState 不写入 Creature 持久化数据
