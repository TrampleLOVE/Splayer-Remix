# Splayer Remix

Splayer Remix 是 SPlayer 的社区修改版，基于上游 3.1.1，遵循 AGPL-3.0。它没有另起炉灶，界面、曲库、
在线服务、插件这些原版的东西都还在；改动集中在 Linux 上那些“装完才发现不对”的地方，另外加了两套
车机风格的界面。

- 原版作者：imsyy
- Remix 维护：TRA
- 与原作者没有隶属关系，本项目独立发布

## 为什么要做这个版本

SPlayer 在 Linux 上最大的问题是它的发行包依赖一个需要较新 glibc 的原生模块。在 Ubuntu 22.04、
Debian 11 这类系统上装完，会陆续遇到这些情况：

- 本地曲库是空的，扫不出歌
- 顶栏、锁屏、媒体键控制不了播放
- 桌面歌词窗口“存在但看不见”，歌词也不滚动
- 任务栏图标变成一个齿轮

原因各不相同，但都出在 Linux 适配这一层。Remix 做的事情就是把这些逐个补上，同时保证原版功能一个不少。

## 保留了原版的什么

网易云音乐的搜索、歌单、排行榜、歌手、播客、评论，本地音乐扫描与本地歌单，下载与缓存，音效与均衡器，
桌面歌词、任务栏歌词，以及 WebSocket 控制接口和插件系统，全部保留。原版的界面和配色也仍然是默认外观。

## 用起来有哪些不一样

### 老发行版也能正常跑

本地曲库的扫描逻辑用纯 JS 重写，不再强依赖那个要 GLIBC 2.38 的原生模块。原生模块可用时仍然优先用
（速度更快），不可用就自动回退，用户不需要做任何选择。标签解析、内嵌封面缓存、分批入库、删除同步
这些能力都在。

系统媒体控制也一样：内置了一份纯 JS 的 MPRIS 服务，顶栏、锁屏、媒体键都能用。切歌通知走 freedesktop
通知协议，GNOME、KDE、XFCE、Cinnamon、MATE 下都能正常弹出。

### 桌面歌词

修复了 Wayland 下歌词窗口不映射、歌词不滚动的问题。可执行文件名、桌面项、图标名和 `StartupWMClass`
保持完全一致，从源头避免了“图标变成齿轮”。

另外加了一个「永远置顶桌面歌词」开关：开启后歌词会待在所有窗口最上层，同时鼠标可以直接穿过它，
点不到歌词，也不会挡住下面窗口的操作。Wayland 原生协议本身不提供置顶能力，这种情况下用
`--ozone-platform=x11` 启动即可（会走 XWayland）。

### 车机界面

在「设置 → 外观 → 车机模式」里可以开启，有 STI 和 Mpower 两种风格：

- **STI**：参照斯巴鲁 WRX 的中控，竖屏比例，九宫格玻璃图标，顶部是车外温度、时间、信号，底部是
  播放控制、音量和一条气候栏。
- **Mpower**：参照宝马 iDrive/NBT，横向布局，红橙配色，左侧圆形控制器外圈显示播放进度，主菜单是
  横向滑动的磁贴，播放页是「列表 + 圆形封面 + 歌词」三栏。

两种风格都支持自定义壁纸，宽屏、窄屏、窄屏全屏可以分别设置，缩放方式也能单独选。

### 低占用模式

关掉动画、模糊、频谱和大背景，适合老机器、虚拟机和远程桌面。低占用模式可以单独设置字体和壁纸，
和标准模式互不影响。

## 两个构建版本

同一个版本号会出两套包，功能一致，区别只在是否带原生模块：

| | compat | full |
| --- | --- | --- |
| 原生模块 | 不含 | 含 |
| 本地曲库 | 纯 JS 扫描 | 原生优先，失败回退 |
| 媒体控制 | 纯 JS MPRIS | 原生 + 纯 JS 回退 |
| 下载 | 不可用（会给出提示） | 可用 |
| 适合 | 老发行版、不确定环境 | 新系统、想要完整能力 |

不确定选哪个就用 compat，除了下载之外功能完整。

## 系统要求

full 版本的下限由 `better-sqlite3` 和原生模块决定，大约需要 glibc 2.34，也就是 Ubuntu 22.04、
Debian 12 及以上。compat 版本在 `better-sqlite3` 加载失败时会自动切到纯 JS 的 JSON 曲库，
下限回到 Electron 本体，Ubuntu 20.04、Debian 11 都可以运行。

理论上在更老的系统里构建还能再降低，但 Node.js 20 本身要求 glibc 2.28，所以 18.04 不在支持范围内。

## 安装

```bash
# Debian / Ubuntu
sudo apt install ./splayer-remix-<版本>-amd64.deb

# Fedora / openSUSE
sudo dnf install ./splayer-remix-<版本>-x86_64.rpm

# AppImage（任意发行版）
chmod +x splayer-remix-<版本>-x86_64.AppImage
./splayer-remix-<版本>-x86_64.AppImage

# Flatpak
flatpak install ./splayer-remix-<版本>-full-x86_64.flatpak
```

安装后可以在应用菜单里找到「Splayer Remix」，也可以在终端执行 `splayer-remix`。

卸载：

```bash
sudo apt remove splayer-remix        # deb
sudo dnf remove splayer-remix        # rpm
flatpak uninstall io.github.tra.splayer_remix
```

配置和缓存放在 `~/.config/Splayer Remix`，需要彻底清理时手动删除即可。

## 需要注意的地方

- **在线功能依赖网易云接口**，需要登录，并受地区和账号权限限制。第三方接口随时可能变化或失效，
  这属于上游行为，不是本修改版能控制的。
- **full 版本的下载依赖 `native/tools`**，在较老的 glibc 上这个模块加载不了，此时下载会给出提示，
  不会崩溃。
- **Wayland 下的窗口置顶由合成器决定**，部分桌面环境不允许歌词始终置顶。
- **与 SPlayer 共存**：包名、appId、配置目录、桌面项都是独立的，可以和原版同时安装。
- **协议**：AGPL-3.0。修改和再分发需要保留原作者版权声明，并提供源代码。

## 致谢

- [SPlayer](https://github.com/SPlayer-Dev/SPlayer)，原版作者 imsyy
- 原版用到的开源项目：Vue、Naive UI、Electron、music-metadata、better-sqlite3 等
