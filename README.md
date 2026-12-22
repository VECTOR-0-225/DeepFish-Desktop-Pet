# 大肥鱼桌宠 · DeepFish Desktop Pet

Windows 上的 Live2D 桌面伙伴。按住鼠标右键摸摸她的头，播放音乐时她会跟着节拍摇摆。专注计时结束、待办完成和日程到点时，她也会用动作和气泡回应。

<p align="center">
  <img src="docs/preview/摸头反应预览.png" width="40%" alt="摸头时大肥鱼眯眼脸红">
  <img src="docs/preview/比心反应预览.png" width="40%" alt="识别比心手势后的爱心眼">
</p>

**本仓库提供源码和 Windows 构建脚本。** 完整角色模型和 Live2D Cubism Core 需要从原作者及 Live2D 官网分别获取，获取方式见下方。非官方同人项目，未接入 Agent。

## 和她互动

| 操作 | 效果 |
| --- | --- |
| 右键短按 | 打开互动面板，可试演手势、切换跟随模式、调整待机与音乐设置 |
| 按住右键在头脸上来回移动 | 白手跟随光标，摸到两侧会眨眼，摸久了会脸红，松手后的反应随时长变化 |
| 左键拖动、滚轮缩放 | 移动宠物、调整大小，也能在面板切换半身或全身 |
| 选择「只跟随鼠标」 | 用鼠标控制头部和双眼，关闭摄像头 |
| 开启摄像头 | 追踪人脸、模仿双眼，识别举手、食指、点赞、比耶、握拳和比心 |
| 播放音乐 | 根据节奏摇摆和换表情，支持三档强度。网页音乐需单独勾选「浏览器网页」 |

在「待机与音乐」里可以试演 11 种小动作和 20 段小剧场，调整待机间隔与整点报时。「装扮与动作」提供眼镜、兔牙、钢盆帽等搭配。日常工具支持番茄专注、待办清单、日程提醒、正倒计时、习惯打卡和周期提醒。

<p align="center">
  <img src="docs/preview/待机与音乐预览.png" width="34%" alt="待机与音乐面板">
  <img src="docs/preview/装扮与动作预览.png" width="24%" alt="装扮与动作面板">
  <img src="docs/preview/日常工具预览.png" width="28%" alt="日常工具与番茄钟">
</p>

[阅读完整使用说明](docs/使用说明.txt)

## 从源码构建

### 1. 准备本地文件

- 从[神宫凉子的模型发布页](https://www.bilibili.com/video/BV1KmxY66EZ3/)按作者说明获取大肥鱼。保留原有目录结构，确认模型目录中有 `大肥鱼.model3.json`、`大肥鱼.png` 和 `Animation`。
- 从 [Live2D 官方网站](https://www.live2d.com/sdk/download/web/)获取 Cubism SDK for Web。将其中的 `Core/live2dcubismcore.min.js` 放到本项目的 `vendor/live2dcubismcore.min.js`，或用环境变量 `CUBISM_CORE` 指定该文件的完整路径。开发时使用了 Core 5.1。
- 在 Windows x64 上准备 Node.js 20 或更高版本、支持 C++17 的 MinGW-w64 和 .NET Framework 4.x。请确保命令行可运行 `g++.exe`、`curl.exe` 和 `tar.exe`。

### 2. 编译并启动

在项目根目录打开 PowerShell，按实际位置修改第一行。若模型已经位于默认路径 `G:\DeepSeek免费公皮\DeepSeek`，可跳过第一行。

```powershell
$env:DEEPFISH_MODEL_DIR = 'D:\模型\DeepSeek'
node scripts/build.cjs
.\dist\大肥鱼桌宠.exe
```

构建时会下载并校验 Electron、PixiJS、pixi-live2d-display、MediaPipe 及人脸和手势识别文件，缓存放在 `.cache`。无需另行执行 `npm install`。构建产物位于 `dist`，请保持启动器与 `runtime` 在一起。移动模型后，更新路径并重新构建。

### 3. 运行测试

以下测试只需 Node.js，可在没有模型、摄像头和扬声器的环境中运行。

```powershell
node tests/test-daily.js
node tests/hand-check.cjs
node tests/trioUnit.cjs
```

覆盖计时与提醒、比心关键点、待机动作、报时、摸头时长和模拟节拍。实际跟拍效果取决于播放软件、音量和歌曲节奏。

## 隐私和本地数据

- 摄像头默认关闭。启用后在本机分析人脸和手势，不保存画面或人脸模板。锁屏、休眠或退出时释放摄像头。
- 随音乐摇摆默认识别音乐软件。所选来源播放时，Windows 音频组件会分析对应输出设备的混合声音。它不使用麦克风，不保存或上传音频。取消勾选两种来源即可关闭。
- 窗口位置和偏好保存在 `%APPDATA%\大肥鱼桌宠\position.json`，日常数据保存在同目录的 `daily.json`。提醒需要桌宠保持运行。

## 署名与许可

角色原型为上善无形「溟月」，人设为 ZipZipPipe。原画及拆分由神宫凉子完成，Live2D 建模由霓虹猫_NeonNeko 完成。请遵守模型随附的《使用须知》，请勿重新分发完整模型。角色与模型的权利归各自作者所有。

摸头、待机及音乐互动参考 [Rockau/DeepFish-desktop-pet](https://github.com/Rockau/DeepFish-desktop-pet/tree/086a507be78b4e61a9c53b1f7e9013649425c9b9)。台词和部分动作数据经适配使用，相关内容受 [PolyForm Noncommercial 1.0.0](licenses/DeepFish-LICENSE.txt) 约束，仅限非商业用途。

Required Notice: Copyright (c) 2026 Rockau

构建脚本使用 Electron 39.2.7、PixiJS 6.5.10、pixi-live2d-display 0.4.0 和 MediaPipe Tasks Vision 0.10.18。各依赖与 Live2D SDK 遵循其各自的许可。
