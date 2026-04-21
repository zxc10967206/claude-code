# Phase 0: 数据层重构 — 统一使用 @pkmn/sim 数据源

## 目标

将物种数据来源从「硬编码 + PokeAPI 远程拉取 + 磁盘缓存」切换为「@pkmn/sim 内置数据」。所有现有功能保持不变。

## 为什么先做这个

- 后续战斗引擎依赖 @pkmn/sim 的 Dex 数据
- 消除 PokeAPI 网络依赖，离线可用
- 减少代码量和维护负担

## 改动清单

### 1. 安装依赖

**文件**: `packages/pokemon/package.json`

```json
{ "dependencies": { "@pkmn/sim": "^0.9.38", "@pkmn/data": "^0.9.38" } }
```

### 2. 新建数据访问层

**新文件**: `packages/pokemon/src/data/pkmn.ts`

统一的 @pkmn/sim 数据查询接口，所有模块通过此文件访问 Pokemon 数据：

```typescript
import { Dex } from '@pkmn/sim'
import { Generations } from '@pkmn/data'

// 单例初始化
const gens = new Generations(Dex as any)
export const gen = gens.get(9)

// 查询 API
export function getSpecies(id: string) { return gen.species.get(id) }
export function getMove(id: string) { return gen.moves.get(id) }
export function getAbility(id: string) { return gen.abilities.get(id) }
export function getType(id: string) { return gen.types.get(id) }
export function getLearnset(id: string) { return gen.learnsets.get(id) }
```

### 3. 重写 species.ts

**文件**: `packages/pokemon/src/data/species.ts`

- 删除 170 行 FALLBACK_SPECIES_DATA 硬编码
- 改为从 `pkmn.ts` 的 Dex 查询
- 保持所有现有导出签名不变 (`getSpeciesData`, `getAllSpeciesData`, `SPECIES_DATA`)
- 保持 SpeciesData 类型不变（此 Phase 不改类型）
- `ensureSpeciesData()` 和 `refreshAllSpeciesData()` 改为空操作（数据已内置）

### 4. 删除文件

- `packages/pokemon/src/data/api.ts` — PokeAPI 远程拉取
- `packages/pokemon/src/data/dataCache.ts` — 磁盘缓存

### 5. 清理依赖

- `names.ts` 中的 SPECIES_PERSONALITY 可以保留（这是自定义数据，@pkmn/sim 没有）
- `evMapping.ts` 保留（工具→EV 映射是自定义数据）
- `evolution.ts` 保留（进化链可以从 Dex 重建，但此 Phase 保持不变）
- `xpTable.ts` 保留（XP 公式是自定义实现）

### 6. 更新导出

**文件**: `packages/pokemon/src/index.ts`

- 新增导出 `pkmn.ts` 的查询函数
- `ensureSpeciesData` / `refreshAllSpeciesData` 保留导出（空操作）

## 不改的东西

- `types.ts` — Creature、SpeciesData 等类型不变
- `core/` — 所有核心逻辑不变
- `ui/` — 所有 UI 组件不变
- `sprites/` — 精灵图缓存不变
- `src/buddy/` — 主应用集成不变

## 验证

1. `bun run typecheck` 零错误
2. `bun test packages/pokemon/` 全部通过
3. `bun run dev` → `/buddy` 所有功能正常（pet、dex、egg、switch）
4. 断网状态下所有功能正常
