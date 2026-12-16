# P2.7a 游戏配置

发布入口为 [src/game.json](../src/game.json)。页面只提供导出。用户发回文件后，核对变更，替换入口文件，运行 `npm test` 和 `npm run build`。如果发布配置发生变化，本机草稿会重置，发布前提醒用户先导出。

- `version` 固定为 2，`entryScene` 指向 `scenes` 中的场景。场景保存游戏相机 `camera`、渲染与环境参数 `render`、实例 `objects`。编辑相机、选中项、历史和单体预览不导出。
- 场景实例用 `model` 引用模型，或用 `primitive` 指定图元并传入 `params`。二选一。模型和图元名称不可冲突。场景内的实例 ID 唯一。
- `models` 保存命名组合。每个模型的 `children` 只允许图元，部件 ID 在模型内唯一。楼层等差异可新建共享图元的组合。当前民居参数面板仍统一修改 residence 的首个屋顶和对应山墙。
- 部件和实例均使用局部 XYZ 数组。position 单位为米，rotation 为 XYZ 欧拉角，单位为弧度，scale 为正数倍率。省略时使用零位移、零旋转和单位缩放。部件烘焙为模型原型，编辑时实例共享几何，离开场景编辑后合批。
- `materials` 保存相对全局笔墨的倍率。着色器 ID 及显示名在 [materialIds.js](../src/config/materialIds.js)，没有另建材质注册机制。

## 增加图元

在 [primitives.js](../src/config/primitives.js) 的注册表冻结前注册类型、名称、分类、严格 Zod 对象和生成函数。现有 add 包装器会把几何生成器接到统一的绘制接口。数字参数通过 slider 提供名称、描述、默认值、上下界、步长与单位。浮点步长用于界面，整数步长同时约束输入。新图元自动进入预览与添加列表。在「资产」按分类、名称或 ID 查找，添加后回到「场景」并自动选中。「参数」按选中图元的 schema 生成滑杆，改动写入实例 params。民居显示共用模型的屋顶参数。位置单位为米，旋转面板以度数显示并按弧度写入。

运行 `npm run schema`，提交 [整份配置](../schemas/game.schema.json) 和 [各图元参数](../schemas/primitives) 的 JSON Schema。构建前自动执行 `npm run schema:check`。JSON Schema 描述输入结构，省略项由 Zod 在读取时补齐。跨对象引用和 ID 重复由 Zod 额外校验。

## 兼容旧稿

[src/scene.json](../src/scene.json) 固定保留原始 v1 基准，供首次加载时比对旧草稿。新草稿写入 moju-game-v2，旧键保留。收到旧导出时运行以下命令，核对输出后再替换入口。

```sh
node scripts/migrate.js moju-scene.json > game-v2.json
```
