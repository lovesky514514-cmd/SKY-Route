# SKY Route · G1 Preview

伴随大学四年的动态成长导航系统。首个浏览器闭环预览，通用演示路线，尚未完成校方规则接入。

- 体验：`web/route/index.html`（单文件，浏览器运行）
- 构建：`python -m models.build_route`
- 测试：`python -m pytest -q`、`node --test tests/web/route.test.cjs`
- 本轮记录：`docs/history/004-g1-preview.md`

以下保留 G0.2 研究版本说明。

# SKY Route G0.2

新增 C3/H2 约束传播、Intent Lite 网页模型、确认后 JSON 规划预览桥接。

- 直接体验：`web/index.html`（单文件离线网页）
- 实验记录：`docs/g02.md`，`results/model_evaluation.json`，`results/browser_model.json`
- 模型训练：`python -m pip install -r requirements-research.txt -r requirements-model.txt`，`python -m models.train`，`python -m models.build_web`
- 模型草稿预览：`python -m skyroute.intent_bridge data/sample_goal_draft.json`

以下为原 G0.1 基线说明。

# SKY Route · G0

大学成长路线的独立规划引擎实验工程。不是已完成的学生端产品。

## 快速运行

Python 3.13.5 实测。核心 B2 只使用标准库；完整研究需要 NumPy、SciPy 和 pytest。

```bash
python -m skyroute.demo
python -m pip install -r requirements-research.txt
python -m experiments.benchmark
python -m experiments.stress
python -m pytest -q
```

`skyroute.demo` 不使用真实学生数据、不请求网络；未安装 SciPy 时 H1 无法进行 MILP 兜底，返回 UNKNOWN 而非伪造解。运行结果保存在 `results/`，复现实验会更新结果文件。

## 工程结构

- `skyroute/model.py`：数据契约、DAG 检查、独立硬约束验证、差分。
- `skyroute/solvers.py`：B0/B1/B2/C1/C2/H1 六种算法。
- `skyroute/store.py`：SQLite 版本事务、CAS、回滚、JSON 校验备份。
- `skyroute/demo.py`：目标切换、确认、备份恢复的合成演示。
- `experiments/`：48 场景基础实验与 4 场景压力实验。
- `tests/`：参数化契约、枚举 oracle 与版本事务测试。
- `data/`：合成输入，不含学校真实规则。
- `docs/`：设计、评估、验收和参考审读记录。
- `references/`：立项书及既有 257 仓库索引，非已移植依赖。

## 当前状态

研究原型。B2 默认快速路径；H1 为带独立求解器的研究候选。G1 前须完成强基线、复杂度门控、规则目录、周粒度、跨端 UI 以及真实数据核验。未执行公开推送，未指定项目发布许可证。