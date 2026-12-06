<div align="center">

  <img src="icon.svg" alt="天途导航图标" width="120" height="120">

  <h1>天途导航・SKY-Route｜大学生动态成长导航系统，伴你四年</h1>

  <p><strong>天途导航，伴你四年。</strong></p>

  <p>从入学到毕业，把学业、竞赛、科研和未来方向串联成一条可持续调整的成长路线。</p>

  <p>
    <a href="https://lovesky514514-cmd.github.io/SKY-Route/">在线体验</a> ·
    <a href="docs/project-charter.md">项目立项书</a> ·
    <a href="docs/history/">研发记录</a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/version-v0.14.5-3D5BD9" alt="Version">
    <img src="https://img.shields.io/badge/platform-Web%20%2F%20PWA-398B73" alt="Platform">
  </p>

</div>

## 项目简介

大学四年不是一张固定的任务清单。学生的专业、兴趣、时间和发展方向都可能改变。天途导航以个人成长路线为核心，结合公开教育资料与发展机会，将长期目标转化为日常可执行的学习行动，并在目标变化时保留已有成果。

网站无需安装 AI 软件、配置显卡或填写 API Key。

## 功能

| 模块 | 能力 |
| --- | --- |
| 成长路线 | 学生画像、八学期规划、目标切换、约束校验、路线差分确认 |
| 培养资料与成长档案 | 公开来源匹配、课程图谱展示、成果记录、历史版本恢复 |
| 公告中心 | 竞赛、科研、升学等公开信息，关键词与类别筛选、原文跳转、机会方案预览 |
| 今日与学习计划 | 长期任务、子任务、循环任务、自动排程 |
| 课程表 | 周次与节次网格、单双周、调课、学校作息、XLSX / HTML / CSV / JSON 导入与校对 |
| 专注与时间账本 | 番茄钟、正计时、倒计时、实际学习时长和分类统计 |
| 网页小模型 | 首次引导期间异步下载，浏览器内语义识别，失败时仍可手动规划 |

## 使用方式

1. 打开[天途导航](https://lovesky514514-cmd.github.io/SKY-Route/)，完成或跳过首次引导。
2. 在成长路线中填写学校、专业、入学年份及个人目标，预览并确认路线。
3. 在公告中心发现机会，将适合的机会安排进成长计划。
4. 使用学习工作台执行任务、记录成果，并按需要调整路线。

个人问卷和学习记录在浏览器内处理。建议定期导出备份；清理浏览器站点数据可能导致本地记录丢失。

## 技术架构

```mermaid
flowchart TD
    A[学生画像与成长目标] --> B[网页轻量语义模型]
    C[公开教育资料与机会目录] --> D[来源与适用性核验]
    B --> E[动态成长规划]
    D --> E
    E --> F[约束校验与差分确认]
    F --> G[学习任务与自动排程]
    G --> H[学习证据与成长档案]
    H --> E
```

- **成长规划**：基于 DAG 的任务依赖、时间窗、容量约束、增量重规划与成果保护。
- **机会规划**：结合目标、已知资格、时效和时间预算，比较候选组合。
- **本地推理**：字符 N-gram 与轻量分类模型，JavaScript 浏览器推理，用户确认后才修改画像或路线。
- **数据层**：3196 条高校名单参考记录、来源分级、公告去重与课程图谱。
- **Web 部署**：GitHub Pages、PWA、Service Worker、本地存储与 IndexedDB 学习备份。

## 当前状态

当前网页版本：**v0.14.5**。

已上线网页采用公共资料快照与浏览器端规划。搜索入口可跳转外部搜索，但自动联网采集任务尚未完成部署；完整高校名单不代表所有学校官网、培养方案及毕业规则已核验。课程图谱仅在匹配资料可用时展示，公告资格与截止时间以主办方及学校原文为准。

小模型在合成留出语料上进行了评估，尚未经过真实学生群体验证。原生微信小程序、网页图片/PDF 课表识别和正式毕业学分审计不属于当前已验收功能。

## 仓库结构

```text
index.html          网站入口
src/                学习工作台、规划、公告、模型与引导
public-data/        公共资料快照与高校目录
data/universities/  高校数据与来源声明
deploy/pages/       部署与采集工程归档
docs/               立项书与研发记录
sw.js               离线资源缓存
```

本仓库包含当前网页部署文件和阶段性研发归档。完整研究源码、算法实验及原始本地 Git 历史另行交付，不能将远端网页快照视为完整研究工程。

## 开发记录

- [立项与任务书](docs/project-charter.md)
- [StudyPlanner 完整底座融合](docs/history/008-studyplanner-integration.md)
- [四项核心技术集成](docs/history/015-four-engine-integration.md)
- [成长路线首页与公告中心](docs/history/017-route-first-notices.md)
- [首次引导与模型异步加载](docs/history/018-onboarding-model-loader.md)
- [全站导航回归](docs/history/019-all-navigation-regression.md)
- [中文品牌与文档更新](docs/history/020-brand-and-readme.md)

## 致谢与来源

- StudyPlanner 原始构想由 **Hexust** 提出；天途导航保留其学习工作台及原始署名。
- 高校名单参考 [cn-universities](https://github.com/roy-tian/cn-universities)，详见[数据来源及许可证](data/universities/NOTICE.md)。
- 原 StudyPlanner 第一方代码采用 Apache-2.0，见 [LICENSE](LICENSE) 与 [NOTICE](NOTICE.txt)。融合项目整体发布权属及第三方授权仍需分别核验。

---

<div align="center">
  
**天途导航，伴你四年。**

</div>
