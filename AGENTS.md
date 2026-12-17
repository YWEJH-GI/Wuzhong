# 五中漫游开发指南

在本目录维护源码。上一级的原版 HTML 是迁移基线。改动写进 src 和 index.html，dist 与 release 由构建生成。素材库、原始 Word 和测试截图不属于网站包。

## 代码入口

| 任务 | 优先查看 |
| --- | --- |
| 入口、加载失败回退、共享状态 | src/main.ts、src/core/state.ts、src/core/dom.js |
| 模型、照片、地形和光照加载 | src/core/assets.ts、src/world/geometry.ts、src/assets |
| 相机、投影、行走、键鼠与触屏 | src/core/projection.ts、src/core/camera.ts、src/controls/navigation.js |
| 班级、楼层、地点菜单 | src/world/layout.ts、src/world/views.js |
| 楼梯、开敞连廊、书架、碰撞 | src/buildings/stairs.js、src/physics/floors.ts |
| 教室、桌椅、体育馆与其他场景 | src/buildings/classrooms.js、gym.js、interiors.js |
| 东门、食堂门面、树木、西操、湖面动物 | src/world/outdoors.js、src/world/paths.ts、src/buildings/interiors.js |
| 师生资料、对话和名册 | src/npc/roster.js、src/npc/journal.js |
| 人物外观、走动、路线、碰撞 | src/npc/models.js、src/npc/crowd.js |
| 天空、水面、阴影、合影与材质 | src/render/renderer.js、src/render/shaders、src/render/atlas.js |
| 小地图、图集、界面 | src/ui/map.js、src/ui/gallery.js、src/ui/campus.css、index.html |

## 修改约定

- 世界坐标以 Z 为高度，向北为正 Y。水平距离经 campusScale 换算，楼高保持原值。楼梯参数 crossStair 与连廊家具参数 hallLayout 在 floors.ts 共享。改几何时同步核对行走区域和小地图。
- 阅览区和 X 型楼梯之间有通高实墙。阅览区南北两端开放，沿窗通行，中间设桌椅，两端各有书架。一楼墙中央保留通向中庭的通道。
- 新民楼、至善楼和北侧教学楼用 sharesXinminPlan 共用布局。至善楼沿中轴镜像，北侧教学楼与新民楼平行，楼名待确认。各楼 1–4 层南北两翼各有一间小教室，朝中轴的走廊尽头是半墙加栏杆。endRooms 独立于原有的 rooms 和班级索引。改小教室尺寸时同步检查 floors.ts、两处片元着色器和 map.js。
- 素材编号见上级目录的五中漫游回忆录素材库。outdoors.js 按区域标注 IMG 编号，paths.ts 维护室外坐标和碰撞范围。新增室外设施要检查原有校园网格是否遮挡，避免占用通行路线。
- 地点编号被传送、NPC 和图集引用。新增地点可追加到 views 末尾并加入菜单组。默认 46 是一班，50 是东梯相关视角，117 是阳台外侧，118 是北侧书架，119 是四楼桌椅。
- 120–143 是三栋楼的小教室，144–149 是走廊栏杆，150–156 是校园近景。可用 `node tests/browser.mjs dev --views=119,127,144,146,148,150,151,153,156` 只截取指定画面。带 --views 时会跳过对话、合影及图集测试。
- 师友录以 xy5z-class21 保存索引。调整角色顺序前考虑存档迁移。照片为 01 至 46 号 WebP，标题和地点映射在 gallery.js。
- 校园网格使用交错的 XYZ 和材质编号。保留定制 WebGL2 通道时，修改 Three.js 相机要同时验证人物标签、反射和合影投影。
- 让两个发布版本共用同一份源码。新增资源通过 Vite 导入，确保离线构建能内联。需要变更图片数量或数据格式时一并更新测试、加载器和离线检查。

## 验证

先运行 `npm.cmd test` 和 `npm.cmd run check`。要交付新版时运行 `npm.cmd run release`，随后运行 `npm.cmd run test:browser`。浏览器测试在 127.0.0.1 的子目录预览网站，另用断网的 file 地址加载单文件。需要对照基线时运行 `node tests/browser.mjs ../五中漫游_2021级版.html`。不要把含个人信息的内容推送到公开服务，除非用户明确要求。
