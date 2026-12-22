## v1.1.0 更新

- 在「桌宠大小」里拖动滑杆或点加减按钮，实时预览大小。可以一键恢复 100%，也能滚动滚轮或通过托盘菜单缩放。
- 大肥鱼支持 40% 到 200% 缩放，上限根据可用屏幕空间调整。重启后保留大小。
- 设置现在是独立窗口，按住顶部标题栏就能拖动，按 Esc 关闭。再打开时保留上次的位置。
- 重新整理了显示、手势和音乐设置，调节时可以同时看见大肥鱼的反应。

## Windows x64 下载

下载以 **win-x64.zip** 结尾的文件，完整解压后无需安装 Node.js 或编译器。运行前请准备两份本地素材。

1. 从[神宫凉子的模型发布页](https://www.bilibili.com/video/BV1KmxY66EZ3/)获取模型，把完整的 `DeepSeek` 文件夹放在启动器旁。确认目录内有 `大肥鱼.model3.json` 和 `Animation`。
2. 从 [Live2D 官方网站](https://www.live2d.com/sdk/download/web/)获取 Cubism SDK for Web，将其中的 `Core/live2dcubismcore.min.js` 放在启动器旁。
3. 双击 `大肥鱼桌宠.exe`。右键短按打开面板，按住右键在头上移动可摸头。

## 本版功能

- 鼠标跟随、摄像头人脸与双眼追踪、六种手势和比心互动
- 摸头、换装、待机小剧场、整点报时和随音乐摇摆
- 番茄专注、待办、日程、计时器、习惯打卡和周期提醒

摄像头默认关闭，识别在本机完成。压缩包不包含完整角色模型、Cubism Core 或个人数据。Windows 程序未做代码签名，可对照 `SHA256SUMS.txt` 核验下载内容。

开发者可下载同版本的 `.tgz` 构建工具包，或使用仓库关联的 GitHub Packages npm 包。详见 [README](https://github.com/VECTOR-0-225/DeepFish-Desktop-Pet#readme)。

角色原型为上善无形「溟月」，人设 ZipZipPipe，原画及拆分神宫凉子，Live2D 建模霓虹猫_NeonNeko。部分台词和动作参考 [Rockau 的 DeepFish](https://github.com/Rockau/DeepFish-desktop-pet)，受 [PolyForm Noncommercial 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0/) 约束。

Required Notice: Copyright (c) 2026 Rockau
