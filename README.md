# 子时水巷：阴雾志异 · 水纹开扉版

从仓库根目录执行 `npm install` 和 `npm run dev`，或用 `npm run build` 构建 Vite 版。编辑入口是 `index.html`，素材由 `public/assets/` 提供。继续开发 AI Studio 项目时，从正确的 GitHub 项目 **Pull**；不要用旧 ZIP 覆盖当前工程。

**水纹开扉：** 从大街的「码头 · 看河灯」走起。Q 看水纹和石刻，N 回看拓印；古寺内院的香炉旁按 T 打开河纹盘。解开后，莲门连接内院与码头，可双向往返。谜题可选，不消耗道具或改变主线。大街可切换原画和「3D 大街」。

**试玩：** WASD 移动、E 互动、Q 阴阳眼、H 指路。在佛堂可按 1–4 切换世界阶段，返回大街和古寺其他区域时保留当前阶段。F10 或「设置 → 开发者模式」可以直接预览阶段和地点，退出后回到正常进度。井影战里 J 出符、Q 护灯。

**四阶段：** 晴和 → 阴雾 → 藤影 → 空镇。大街的新居民始终不攻击，也不是任务或战斗的前置条件。

**离线：** `python3 scripts/export_offline.py --out builds` 从当前源生成单文件试玩版与可编辑 ZIP。ZIP 中素材在与 HTML 同级的 `assets/`，解压后可用 `python3 -m http.server 8000`。当前版本：[可编辑 ZIP](Yinwu-Chronicles-River-Glyphs.zip) · [单文件试玩](standalone_playable.html)。四阶段版与合并版 ZIP 保留作历史版本。

**存档：** 可读取旧存档。v2 和 v3 分开保存；请勿在同一地址同时运行使用 v3 存档的不同版本。代码 ZIP 不包含浏览器存档；不同地址或浏览器仍各自有独立进度。

[统一版合并记录](MERGE-MATRIX.md) · [AI Studio 继续开发说明](AI_STUDIO_PROMPT.md)
