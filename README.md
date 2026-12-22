# 大肥鱼桌宠 · DeepFish Desktop Pet

Windows 上的 Live2D 桌面伙伴。按住鼠标右键摸摸她的头，播放音乐时她会跟着节拍摇摆。专注计时结束、待办完成和日程到点时，她也会用动作和气泡回应。

<p align="center">
  <img src="docs/preview/摸头反应预览.png" width="40%" alt="摸头时大肥鱼眯眼脸红">
  <img src="docs/preview/比心反应预览.png" width="40%" alt="识别比心手势后的爱心眼">
</p>

[**下载 Windows x64 便携版**](https://github.com/VECTOR-0-225/DeepFish-Desktop-Pet/releases/latest)　·　[GitHub Packages](https://github.com/VECTOR-0-225/DeepFish-Desktop-Pet/packages)　·　[使用说明](docs/使用说明.txt)

## 下载后怎么启动

在 Releases 中选择以 `win-x64.zip` 结尾的文件并完整解压。便携版已包含运行环境，无需安装编译器。请从[角色原作者](https://www.bilibili.com/video/BV1KmxY66EZ3/)获取模型，从 [Live2D 官网](https://www.live2d.com/sdk/download/web/)获取 Cubism SDK for Web，将文件按下图放好，再双击启动器。

```text
大肥鱼桌宠.exe
runtime/
live2dcubismcore.min.js    ← SDK 的 Core 目录中获取
DeepSeek/                  ← 保留完整模型目录
  大肥鱼.model3.json
  大肥鱼.png
  Animation/
  ...
```

Windows 程序未做代码签名，下载页提供 SHA256SUMS.txt。非官方同人项目，未接入 Agent。

## 和她互动

| 操作 | 效果 |
| --- | --- |
| 右键轻点大肥鱼或点击设置图标 | 打开独立的设置窗口，按住顶部标题栏拖动，按 Esc 关闭。窗口会记住上次的位置 |
| 按住右键在头脸上来回移动 | 白手跟随光标，摸到两侧会眨眼，摸久了会脸红，松手后的反应随时长变化 |
| 左键拖动大肥鱼、滚动滚轮 | 移动桌宠或按 5% 的步长缩放 |
| 调整「桌宠大小」 | 拖动滑杆或点 − / + 调整，点「重置」恢复 100%。可调 40% 到 200%，上限随屏幕可用空间调整，重启后保留大小 |
| 选择「只跟随鼠标」 | 用鼠标控制头部和双眼，关闭摄像头 |
| 开启摄像头 | 追踪人脸、模仿双眼，识别举手、食指、点赞、比耶、握拳和比心 |
| 播放音乐 | 根据节奏摇摆和换表情，支持三档强度。网页音乐需单独勾选「浏览器网页」 |

在「待机与音乐」里可以试演 11 种小动作和 20 段小剧场，调整待机间隔与整点报时。「装扮与动作」提供眼镜、兔牙、钢盆帽等搭配。日常工具支持番茄专注、待办清单、日程提醒、正倒计时、习惯打卡和周期提醒。

<p align="center">
  <img src="docs/preview/桌宠设置预览.png" width="24%" alt="大小调节和手势互动">
  <img src="docs/preview/待机与音乐预览.png" width="24%" alt="待机与音乐面板">
  <img src="docs/preview/装扮与动作预览.png" width="21%" alt="装扮与动作面板">
  <img src="docs/preview/日常工具预览.png" width="25%" alt="日常工具与番茄钟">
</p>

[阅读完整使用说明](docs/使用说明.txt)

## GitHub Packages

开发者包 `@vector-0-225/deepfish-desktop-pet` 提供源码和 `deepfish-build` 构建命令。请先准备下文的 Windows 工具链。已获包读取权限且[登录 GitHub npm 注册表](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-npm-registry)的用户可以在项目目录执行以下命令。

```powershell
npm install --registry=https://npm.pkg.github.com @vector-0-225/deepfish-desktop-pet
npx deepfish-build --portable
```

也可以从 [Releases](https://github.com/VECTOR-0-225/DeepFish-Desktop-Pet/releases/latest) 下载同版 `.tgz`，用 `npm install .\文件名.tgz` 在本机安装。便携版输出到当前目录的 `.release` 下，按上方说明放置模型和 Core。安装包不会自动运行构建脚本。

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

构建时会下载并校验 Electron、PixiJS、pixi-live2d-display、MediaPipe 及人脸和手势识别文件，缓存放在 `.cache`。无需另行执行 `npm install`。构建产物位于 `dist`，请保持启动器与 `runtime` 在一起。启动时优先读取启动器旁的 `DeepSeek` 目录，再查找构建时配置的路径。

### 3. 运行测试

以下测试只需 Node.js，可在没有模型、摄像头和扬声器的环境中运行。

```powershell
node tests/test-daily.js
node tests/hand-check.cjs
node tests/trioUnit.cjs
node tests/geometry.cjs
```

覆盖缩放、窗口定位、计时与提醒、比心关键点、待机动作、报时、摸头时长和模拟节拍。实际跟拍效果取决于播放软件、音量和歌曲节奏。

## 隐私和本地数据

- 摄像头默认关闭。启用后在本机分析人脸和手势，不保存画面或人脸模板。锁屏、休眠或退出时释放摄像头。
- 随音乐摇摆默认识别音乐软件。所选来源播放时，Windows 音频组件会分析对应输出设备的混合声音。它不使用麦克风，不保存或上传音频。取消勾选两种来源即可关闭。
- 窗口位置和偏好保存在 `%APPDATA%\大肥鱼桌宠\position.json`，日常数据保存在同目录的 `daily.json`。提醒需要桌宠保持运行。

## 署名与许可

角色原型为上善无形「溟月」，人设为 ZipZipPipe。原画及拆分由神宫凉子完成，Live2D 建模由霓虹猫_NeonNeko 完成。请遵守模型随附的《使用须知》，请勿重新分发完整模型。角色与模型的权利归各自作者所有。

摸头、待机及音乐互动参考 [Rockau/DeepFish-desktop-pet](https://github.com/Rockau/DeepFish-desktop-pet/tree/086a507be78b4e61a9c53b1f7e9013649425c9b9)。台词和部分动作数据经适配使用，相关内容受 [PolyForm Noncommercial 1.0.0](licenses/DeepFish-LICENSE.txt) 约束，仅限非商业用途。

Required Notice: Copyright (c) 2026 Rockau

构建脚本使用 Electron 39.2.7、PixiJS 6.5.10、pixi-live2d-display 0.4.0 和 MediaPipe Tasks Vision 0.10.18。各依赖与 Live2D SDK 遵循其各自的许可。
