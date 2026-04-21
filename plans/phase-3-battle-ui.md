# Phase 3: 战斗 UI — 终端交互界面设计

## 目标

基于 Phase 2 战斗引擎的纯 API，设计终端战斗的完整交互界面。本 Phase 只涉及 UI 组件和命令集成，不包含任何引擎逻辑。

## 前置

- Phase 2 完成（引擎 API 就绪：`createBattle`, `executeTurn`, `settleBattle`, `applyMoveLearn`, `applyEvolution`）

## 引擎 API 依赖（Phase 2 提供）

```
createBattle(party, opponent, level, bagItems) → BattleState
executeTurn(state, action) → BattleState
settleBattle(data, state) → { data, learnableMoves, pendingEvolutions }
applyMoveLearn(data, creatureId, moveId, replaceIndex) → BuddyData
applyEvolution(data, creatureId) → BuddyData
```

## 新增文件

```
packages/pokemon/src/ui/
├── BattleConfigPanel.tsx    # 战斗前配置
├── BattleView.tsx           # 战斗主界面
├── SwitchPanel.tsx          # 换人选择
├── ItemPanel.tsx            # 道具使用
├── BattleResultPanel.tsx    # 战斗结算
├── MoveLearnPanel.tsx       # 招式学习
src/commands/buddy/
└── BattleFlow.tsx           # 流程编排（状态机）
```

## 改动清单

### 1. BattleConfigPanel — 战斗配置

**新文件**: `packages/pokemon/src/ui/BattleConfigPanel.tsx`

战斗前让玩家查看队伍、选择对手。

```
┌── 战斗配置 ──────────────────────────────────┐
│                                              │
│  队伍:                                       │
│  ▶ Charizard  Lv.36 🔥🦅  HP ██████ 100%   │
│    Venusaur   Lv.28 🌿☢   HP ██████ 100%   │
│    Pikachu    Lv.25 ⚡     HP ██████ 100%   │
│    Wartortle  Lv.22 💧    HP ██████ 100%   │
│    [空] [空] [空]                             │
│                                              │
│  对手:                                       │
│  [1] 随机遇战（等级自动匹配）                  │
│  [2] 指定对手: _________                      │
│                                              │
│  [Enter] 开始战斗  [ESC] 取消                 │
└──────────────────────────────────────────────┘
```

Props:
```typescript
type BattleConfigPanelProps = {
  party: Creature[]           // 当前 party
  onSubmit: (opponent: { speciesId?: string; level?: number }) => void
  onCancel: () => void
}
```

交互：
- [1] 随机遇战 → 等级范围自动匹配（±5 级）
- [2] 输入物种名（模糊搜索，复用 FuzzyPicker）
- Enter 确认 → 回调 onSubmit
- ESC 取消 → 回调 onCancel
- 空队伍时禁用 Enter，显示提示

### 2. BattleView — 战斗主界面

**新文件**: `packages/pokemon/src/ui/BattleView.tsx`

战斗进行中的主界面，显示双方状态 + 操作选择。

```
┌────────────────────────────────────────────┐
│  野生 Blastoise (Lv.32) 💧                │
│  HP ████░░░░ 78%         [烧伤]            │
│            (对手精灵 ASCII)                  │
│  ── vs ──                                  │
│          (我方精灵 ASCII)                    │
│  Charizard (Lv.36) ♂ 🔥🦅                  │
│  HP ████████ 95%         [特性: 猛火]       │
│                                            │
│  > 选择行动:                                │
│  [1] Flamethrower  PP 15/15                │
│  [2] Air Slash     PP 15/15                │
│  [3] Dragon Rage   PP 10/10                │
│  [4] Slash         PP 20/20                │
│  [S] 换人  [I] 道具                         │
│                                            │
│  效果拔群! Blastoise 受到 23 点伤害!         │
│  Charizard 的猛火特性发动了!                 │
└────────────────────────────────────────────┘
```

Props:
```typescript
type BattleViewProps = {
  state: BattleState                          // 引擎状态
  onAction: (action: PlayerAction) => void    // 回传玩家选择
}
```

视觉要素：
- **HP 条**：>50% 绿色，25-50% 黄色，<25% 红色
- **异常状态标签**：中毒(紫)/烧伤(橙)/麻痹(黄)/冰冻(蓝)/睡眠(灰)
- **对手属性标签**：显示 Type 图标辅助玩家判断克制
- **招式列表**：数字键 1-4 选择，灰显 disabled 招式（PP=0）
- **操作提示**：[S] 换人 / [I] 道具
- **战斗日志**：最近 8 条 BattleEvent，自动滚动

### 3. SwitchPanel — 换人选择

**新文件**: `packages/pokemon/src/ui/SwitchPanel.tsx`

战斗中切换精灵。

```
┌── 换人 ──────────────────────────┐
│  [1] Venusaur  (Lv.28) HP 100%   │
│  [2] Pikachu   (Lv.25) HP 72%    │
│  [3] Wartortle (Lv.22) HP 45% ⚠  │
│  [ESC] 取消                      │
└──────────────────────────────────┘
```

Props:
```typescript
type SwitchPanelProps = {
  party: BattlePokemon[]          // 引擎中的队伍快照
  activeId: string                // 当前场上精灵 ID
  onSelect: (creatureId: string) => void
  onCancel: () => void
}
```

交互：
- 数字键选择精灵
- 已击倒精灵（HP=0）灰显，不可选
- 当前场上精灵标注 ▶，不可选
- ESC 取消

### 4. ItemPanel — 道具使用

**新文件**: `packages/pokemon/src/ui/ItemPanel.tsx`

战斗中使用背包道具。

```
┌── 道具 ──────────────────────────┐
│  [1] 伤药 ×3        恢复 20 HP   │
│  [2] 好伤药 ×1      恢复 50 HP   │
│  [ESC] 取消                      │
└──────────────────────────────────┘
```

Props:
```typescript
type ItemPanelProps = {
  items: BattleState['usableItems']   // 引擎筛选的可用道具
  onSelect: (itemId: string) => void
  onCancel: () => void
}
```

交互：
- 数字键选择道具
- 数量为 0 的不显示
- ESC 取消

### 5. BattleResultPanel — 战斗结算

**新文件**: `packages/pokemon/src/ui/BattleResultPanel.tsx`

战斗结束后展示结果。

```
┌── 战斗结束！胜利！ ──────────────────────┐
│                                         │
│  Charizard 获得了 340 经验值！           │
│  ████████████░░ 75% → 82%              │
│  ⬆ 升到了 Lv.37！                      │
│                                         │
│  努力值获得:                             │
│  ATK +2  DEF +1                         │
│                                         │
│  [Enter] 继续                           │
└─────────────────────────────────────────┘
```

Props:
```typescript
type BattleResultPanelProps = {
  result: BattleResult
  creatures: Creature[]                // 参战精灵（更新后）
  leveledUp: string[]                  // 升级的精灵 ID
  learnableMoves: Awaited<...>['learnableMoves']
  pendingEvolutions: Awaited<...>['pendingEvolutions']
  onContinue: () => void
}
```

视觉：
- 多只参战精灵分别显示 XP/EV
- 升级高亮（箭头 + 等级变化）
- 有新招式/进化时显示提示
- Enter 继续进入后续流程

### 6. MoveLearnPanel — 招式学习

**新文件**: `packages/pokemon/src/ui/MoveLearnPanel.tsx`

升级后学习新招式的交互面板。

```
┌── 新招式！ ──────────────────────────────────┐
│                                              │
│  Charizard 升到了 Lv.37！                    │
│  可以学习: Flamethrower 🔥                    │
│                                              │
│  当前招式:                                   │
│  [1] Ember       PP 35/35                    │
│  [2] Air Slash   PP 15/15                    │
│  [3] Dragon Rage PP 10/10                    │
│  [4] Slash       PP 20/20                    │
│        ^^^^^^^^                              │
│                                              │
│  [Y] 学习（替换选中的招式）                    │
│  [N] 不学习                                  │
│  [← →] 切换替换目标                          │
└──────────────────────────────────────────────┘
```

Props:
```typescript
type MoveLearnPanelProps = {
  creatureId: string
  creatureName: string
  newMove: { id: string; name: string; type: string }
  currentMoves: MoveSlot[]
  onLearn: (replaceIndex: number) => void   // 调用 applyMoveLearn
  onSkip: () => void
}
```

交互：
- 左右键切换替换目标（下划线高亮）
- Y 确认学习（替换选中的招式）→ 调用 Phase 2 的 `applyMoveLearn`
- N 跳过
- 连续多次弹出（每只精灵可能学多个招式）

### 7. BattleFlow — 流程编排

**新文件**: `src/commands/buddy/BattleFlow.tsx`

状态机编排整个战斗流程，串联所有 UI 面板和引擎 API。

```
BattleConfigPanel → BattleView → BattleResultPanel → MoveLearnPanel(×N) → EvolutionAnim(×N)
   (选对手)         (战斗)       (结算)               (学招)              (进化)
```

状态机：
```
config → battle ⇌ switch/item (子状态) → result → learnMoves → evolution → 完成
```

- `config`：渲染 BattleConfigPanel，onSubmit 创建战斗（调用 `createBattle`）
- `battle`：渲染 BattleView
  - 用户选招 → 调用 `executeTurn(action: { type: 'move' })`
  - 用户按 S → 子状态渲染 SwitchPanel，选完后调用 `executeTurn(action: { type: 'switch' })`
  - 用户按 I → 子状态渲染 ItemPanel，选完后调用 `executeTurn(action: { type: 'item' })`
  - `state.finished` → 调用 `settleBattle()` → 进入 `result`
- `result`：渲染 BattleResultPanel
  - Enter → 如果有 learnableMoves 进入 `learnMoves`，否则进入 `evolution`
- `learnMoves`：循环渲染 MoveLearnPanel
  - 每次确认/跳过 → 调用 `applyMoveLearn` → 下一个
  - 全部完成 → 进入 `evolution`
- `evolution`：循环渲染现有 `EvolutionAnim`
  - 每次确认 → 调用 `applyEvolution` → 下一个
  - 全部完成 → `saveBuddyData()` → 结束

### 8. 命令集成

**文件**: `src/commands/buddy/buddy.ts`

```typescript
// /buddy battle           → 打开 BattleConfigPanel（配置面板）
// /buddy battle pikachu   → 快捷：跳过配置，直接指定对手
```

**文件**: `src/commands/buddy/index.ts`

```
argumentHint: '[pet|dex|egg|battle|switch|rename <name>|on|off]'
```

## 不改的东西

- Phase 2 引擎 API 不改
- `types.ts` 不改
- 现有 BuddyPanel、DexView、EggView、CompanionCard 等组件不变
- PC Box UI 不在本 Phase（后续）

## 验证

1. `bun run typecheck` 零错误
2. `bun run dev` → `/buddy battle` 打开配置面板
3. 完整交互流程：
   - 配置 → 选对手 → 开始战斗
   - 选招 → 看到 HP 变化 + 事件日志
   - 按 S → 换人 → 对手出招
   - 按 I → 选道具 → HP 恢复
   - 胜利 → 结算面板 → 升级提示
   - 新招式 → 确认学习/跳过
   - 进化 → 动画
4. 战后数据正确持久化（XP/EV/招式/进化），HP/PP 下次战斗满值
