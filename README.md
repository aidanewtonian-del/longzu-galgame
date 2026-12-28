# 龙族galgame

**《潮声未晚》　/　中文视觉小说　/　Windows x64　/　试玩版 0.5**

[下载 龙族galgame.zip（Windows x64，168 MiB）](https://aidanewtonian-del.github.io/longzu-galgame/)　·　[GitHub 直链](https://github.com/aidanewtonian-del/longzu-galgame/releases/download/v0.5/longzu-galgame.zip)　·　[版本说明](https://github.com/aidanewtonian-del/longzu-galgame/releases/tag/v0.5)　·　[写下试玩感想](https://github.com/aidanewtonian-del/longzu-galgame/issues/new?template=01-feedback.yml)　·　[报告故障](https://github.com/aidanewtonian-del/longzu-galgame/issues/new?template=02-bug.yml)

![绘梨衣站在东京塔前的夕照里，头顶一只小黄鸭](docs/title.png)

八月十六日，东京。你收到一张落款在明天的失物招领单。上面写着一只小黄鸭，可它明明还在绘梨衣头上。

你口袋里有两张去看海的车票。明天早上，两张票都会被检过吗？

## 第一次来玩

1. 下载 `龙族galgame.zip`，完整解压后打开 `龙族galgame` 文件夹。GitHub 直链保存为 `longzu-galgame.zip`，两个压缩包的内容完全相同。
2. 双击 `龙族galgame.exe`，选择「开始故事」。默认进入东京篇。第一次点击后开始播放音乐，本版没有角色配音。
3. 遇到调频时，可以拖动刻度寻找信号，也可以点「自动调频」再接通。读完结局后，可以重选分歧。

**东京篇**有四次选择、三个结局和一段后日谈。部分片段只会在下一次旅途中出现。主菜单的「夏日回忆」里有十张场景和十二页可以跨周目收集的手记。

**雾浦篇**是林澈和汐音的独立故事。从标题右下角切换，两篇的存档和回忆分别保存。

| 操作 | 按键 |
| --- | --- |
| 显示整句、继续阅读 | 鼠标左键、空格或回车 |
| 回到上一句 | ← 或滚轮向上 |
| 选择分支 | 1 或 2 |
| 自动阅读、快进、回看 | A、S、L |
| 快速保存、读取快速存档 | F5、F9 |
| 隐藏对白、全屏、返回 | H、F、Esc |

| 角色立绘 | 绘梨衣手记 |
| --- | --- |
| ![主菜单的角色立绘页，可切换正面姿态与背景](docs/portraits.png) | ![翻开绘梨衣的第一页手记](docs/diary.png) |

## 想听听你的体验

- [分享感想或建议](https://github.com/aidanewtonian-del/longzu-galgame/issues/new?template=01-feedback.yml)　哪一幕让你停了下来？有没有一个选项，你想了很久才按下去？
- [报告故障](https://github.com/aidanewtonian-del/longzu-galgame/issues/new?template=02-bug.yml)　请写清版本、启动方式和出错前的操作。也可以先看看[已有反馈](https://github.com/aidanewtonian-del/longzu-galgame/issues)。

Issues 里的内容是公开的。请把结局细节留在正文，标题用「含剧透」提醒其他玩家。截图前请遮住账号和个人信息，不要上传存档或私人素材。

## 运行与存档

- 桌面版使用 Microsoft Edge WebView2。请保留 `game`、`runtime` 和启动器的相对位置。下载后可以离线游玩。
- 桌面存档和导入的图片保存在游戏旁的 `玩家数据` 目录。更新前请退出游戏并备份此目录。换用新文件夹时，首次启动前将备份副本放在 `龙族galgame.exe` 旁。
- 如果只想读故事，也可以用 Edge 或 Chrome 打开 `game/index.html`。浏览器和桌面版各自保存进度。
- 如果需要核对下载，试玩压缩包的 SHA-256 为 `f14f42e2623bb4b2823ede74be026e155f828b5a859203cc74fcfa46cea56981`。

<details>
<summary>从源码运行、编译与测试</summary>

网页部分没有构建步骤。东京篇在 `game/tokyo.js`，雾浦篇在 `game/story.js`。阅读和选项逻辑在 `game/player.js`，手记在 `game/journal.js`。直接阅读剧本或测试文件会看到剧透。

在 Windows x64 的项目根目录打开 PowerShell，使用 .NET Framework 的 C# 编译器构建桌面启动器。编译前请先退出游戏。

```powershell
& '.\开发工程\启动器\build.ps1' -Mode Release
```

验证分支与手记需要 Python 3、Playwright 和 Microsoft Edge。测试使用单独的浏览器配置，`v04-save.json` 是兼容性测试样本。

```powershell
python -m pip install playwright
python -B -X utf8 '.\开发工程\验证\finallinks.py'
python -B -X utf8 '.\开发工程\验证\journal_test.py'
```

</details>

## 作品说明

东京篇是围绕《龙族》角色创作的非官方同人故事，包含《龙族：卡塞尔之门》的参考画面和据此补绘的立绘。部分美术与声音使用生成工具辅助制作。原作角色、商标及相关素材的权利归各自权利人所有。本仓库未授予相关素材的独立再发行许可。

WebView2 组件随附 [许可说明](runtime/LICENSE.txt) 和 [第三方声明](runtime/NOTICE.txt)。
