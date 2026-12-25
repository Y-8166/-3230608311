# 54 种图形速查

按读者任务查输入，点图名看 Diagram Design 的具体绘制规范。对应关系按本库 04 的图形目录整理。条件替代只保留部分阅读任务，不能直接互换。横线表示本表未指定 RAWGraphs 替代项。

| 图形 | 输入 | 首要检查 | RAWGraphs | 关系 |
|---|---|---|---|---|
|[系统架构](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-architecture.md)|组件与连接|区分包含和调用|—|独立绘制|
|[架构变化](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-architecture-delta.md)|前后节点与变更|两版同坐标|—|独立绘制|
|[系统现状](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-it-state.md)|部门与系统|标明时间截面|—|独立绘制|
|[流程判断](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-flowchart.md)|步骤与条件|分支条件互斥|—|独立绘制|
|[时序交互](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-sequence.md)|角色与消息顺序|纵距不代指耗时|—|独立绘制|
|[状态转换](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-state.md)|状态与触发事件|区分循环和终态|—|独立绘制|
|[实体关系](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-er.md)|实体与基数|核对多对多|—|独立绘制|
|[步骤图](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-steps.md)|动作与序号|禁止省略关键步骤|—|独立绘制|
|[时间轴](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-timeline.md)|事件与回次|等距排版须注明序数|—|独立绘制|
|[版本分支](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-git-graph.md)|提交与父节点|保留合并方向|—|独立绘制|
|[泳道图](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-swimlane.md)|角色与交接|跨道标责任|—|独立绘制|
|[四象限](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-quadrant.md)|双指标与阈值|说明分界依据|Bubble chart|条件替代|
|[雷达图](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-radar.md)|同量纲多指标|固定轴序与范围|Radar Chart|基本对应|
|[极坐标棒图](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-polar.md)|循环类别与值|径向长度归零|Bar chart|条件替代|
|[循环图](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-loop.md)|反馈与方向|证实闭环|—|独立绘制|
|[嵌套图](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-nested.md)|集合与包含|检查子集归属|Circle Packing|条件替代|
|[树形图](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-tree.md)|父子层级|排查环路|Linear dendrogram|条件替代|
|[组织图](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-org-chart.md)|部门与上级|区分兼任|Linear dendrogram|条件替代|
|[分层图](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-layers.md)|层次与依赖|说明上下含义|—|独立绘制|
|[轴测爆炸图](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-exploded.md)|部件与装配顺序|保持投影一致|—|独立绘制|
|[轴测平面图](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-axonometric-plan.md)|空间与邻接|注明比例|—|独立绘制|
|[韦恩图](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-venn.md)|集合与交集|无量化时声明面积无义|—|独立绘制|
|[金字塔与漏斗](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-pyramid.md)|层级或阶段留存|留存需同一队列|Bar chart|条件替代|
|[条形图](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-bar.md)|类别与数量|零基线等比例|Bar chart|基本对应|
|[瀑布图](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-waterfall.md)|起点与增减|期初加变动等于期末|—|独立绘制|
|[矩形树图](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-treemap.md)|层级与总量|叶面积与值成比例|Treemap|基本对应|
|[热力图](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-heatmap.md)|行列与强度|缺失独立于零|Matrix Plot|条件替代|
|[折线图](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-line.md)|有序时间与指标|缺测断线|Line chart|基本对应|
|[甘特图](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-gantt.md)|任务与起止|统一时间尺度|Gantt chart|基本对应|
|[散点图](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-scatter.md)|成对观测值|面积第三变量另标|Bubble chart|条件替代|
|[概览图](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-high-level.md)|系统与边界|仅留关键接口|—|独立绘制|
|[过程图](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-process.md)|阶段与产出|核对输入输出|—|独立绘制|
|[数据分层加工](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-medallion.md)|原始与清洗及汇总|记录各层粒度|—|独立绘制|
|[数据流图](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-data-flow.md)|来源与去向|无数量用等宽边|—|独立绘制|
|[数据平台集成](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-dp-integration.md)|接口与交换方式|区分批处理与实时|—|独立绘制|
|[数据安全矩阵](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-dp-security-matrix.md)|角色与权限|未知权限单列|Matrix Plot|条件替代|
|[桑基图](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-sankey.md)|来源与去向及流量|带宽同尺且核对守恒|Sankey Diagram|基本对应|
|[鱼骨图](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-fishbone.md)|问题与候选原因|假设不作因果|—|独立绘制|
|[沃德利地图](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-wardley.md)|价值链与成熟度|注明判断依据|—|独立绘制|
|[看板](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-kanban.md)|任务与状态|一任务一个当前状态|—|独立绘制|
|[旅程图](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-journey.md)|阶段与触点|情绪需有证据|—|独立绘制|
|[服务蓝图](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-service-blueprint.md)|前台与后台|标明可见边界|—|独立绘制|
|[部署图](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-deployment.md)|节点与运行位置|区分实例和服务|—|独立绘制|
|[依赖弧图](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-dependency.md)|节点与有向边|解释排序与方向|Arc Diagram|条件替代|
|[类图](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-uml-class.md)|类型与继承|标基数|—|独立绘制|
|[故事地图](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-story-map.md)|活动与版本|保留优先序|—|独立绘制|
|[数据库结构](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-db-schema.md)|表与键|核对外键引用|—|独立绘制|
|[生物过程符号图](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-sbgn.md)|实体与关系符号|按图例核对语义|—|独立绘制|
|[需求追踪](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-requirement-traceability.md)|需求与测试|突出未覆盖项|Matrix Plot|条件替代|
|[事件建模](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-event-modeling.md)|命令与事件|区分意图与结果|—|独立绘制|
|[单位网格](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-unit-grid.md)|离散计数与分母|每格同单位并标余数|—|独立绘制|
|[进度网络](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-schedule-network.md)|工期与前置任务|核对关键路径|—|独立绘制|
|[报文结构](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-packet-structure.md)|字段与位宽|合计等于总长|—|独立绘制|
|[程序步骤图](https://github.com/cathrynlavery/diagram-design/blob/main/skills/diagram-design/references/type-procedure-chart.md)|操作与判断|每个出口可追踪|—|独立绘制|

## 替代时需要补什么

- 四象限借用气泡图时固定点面积，补画两条有依据的阈值线。普通散点也应固定面积。
- 极坐标改条形可以比较大小，但会失去首尾相接的周期。漏斗改条形时另标各阶段分母。
- 矩阵图用于权限或需求覆盖时用离散符号。空白、否定、未知各列图例。
- 组织图改树要另列兼任关系。嵌套图改圆形装填须有面积依据，否则回到独立绘制。
- 只有真实流量才使用桑基带宽。人物多次参与同一事件时，先决定计事件、计参与，还是分摊权重。
