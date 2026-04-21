# Phase 1: 招式和特性默认值填充

## 目标

利用 @pkmn/sim Dex 数据，为新生成和已迁移的 Creature 填充真实的 moves/ability 默认值。类型定义已在 Phase -1 完成。

## 前置

- Phase -1 完成（类型 + 存储结构就位）
- Phase 0 完成（@pkmn/sim 数据源可用）

## 改动清单

### 1. 新建 learnsets.ts

**新文件**: `packages/pokemon/src/data/learnsets.ts`

从 @pkmn/sim Dex 查询每个物种的可学招式，按等级分配默认 4 招：

```typescript
import { gen } from './pkmn'
import type { SpeciesId, MoveSlot } from '../types'
import { EMPTY_MOVE } from '../types'

/** 根据物种和等级，从 learnset 中分配最近的 4 招 */
export function getDefaultMoveset(speciesId: SpeciesId, level: number): [MoveSlot, MoveSlot, MoveSlot, MoveSlot] {
  const learnset = gen.learnsets.get(speciesId)
  // 从 learnset 中按 level 过滤，取最近学到的 4 招
  // 每招的 pp/maxPp 从 gen.moves.get(moveId) 获取
}

/** 获取物种的默认特性（第一个非隐藏特性） */
export function getDefaultAbility(speciesId: SpeciesId): string {
  const species = gen.species.get(speciesId)
  return species?.abilities?.['0'] ?? ''
}
```

### 2. 更新 creature.ts

**文件**: `packages/pokemon/src/core/creature.ts`

`generateCreature()` 中：
- `ability` 从 `''` 改为调用 `getDefaultAbility(speciesId)`
- `moves` 从空槽改为调用 `getDefaultMoveset(speciesId, level)`

### 3. 迁移回填

**文件**: `packages/pokemon/src/core/storage.ts`

添加 v2→v2a 迁移（同一版本内回填空字段）：
- 遍历所有 creature，对 `ability === ''` 的用 `getDefaultAbility()` 填充
- 对 `moves` 全为空槽的用 `getDefaultMoveset()` 填充

> 注意：不改 version 号，因为这是回填空值而非结构变更。

### 4. 更新导出

**文件**: `packages/pokemon/src/index.ts`

新增导出 `getDefaultMoveset`, `getDefaultAbility`

## 验证

1. `bun test` 全部通过
2. 新生成的 creature 带有正确的 moves（含 PP）和 ability
3. 旧 v1 数据迁移后，creature 的空 moves/ability 被回填
4. `calculateStats` 等现有函数不受影响
