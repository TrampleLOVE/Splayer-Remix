# 发布到 GitHub 与构建仓库

本文档说明如何把 Splayer Remix 发布到 GitHub，以及需要时如何搭建自己的软件源。

## 1. 发布前检查

```bash
cd source
pnpm typecheck          # 类型检查必须通过
pnpm exec electron-vite build
```

- `package.json` 的 `version` 已递增（例如 `3.1.1-remix.77`）
- `docs/INTRO.md` / `CHANGELOG.md` 已更新本次变更
- `.gitignore` 已排除 `dist/`、`dist-full/`、`out/`、`node_modules/`

## 2. 创建 GitHub 仓库

在 GitHub 新建空仓库（不要勾选 README / .gitignore / License），例如：

```
https://github.com/<你的用户名>/splayer-remix
```

然后：

```bash
cd source
git remote add origin https://github.com/<你的用户名>/splayer-remix.git
git branch -M main
git push -u origin main
```

> 如果使用 SSH：`git@github.com:<用户名>/splayer-remix.git`

## 3. 打标签

```bash
git tag -a v3.1.1-remix.76 -m "Splayer Remix 3.1.1-remix.76"
git push origin v3.1.1-remix.76
```

## 4. 创建 Release 并上传产物

### 方式 A：网页

1. 仓库页 → **Releases** → **Draft a new release**
2. 选择刚推送的 tag
3. 标题写 `3.1.1-remix.76`
4. 说明里写更新内容（可从 `CHANGELOG.md` 复制）
5. 上传以下文件（**兼容版与完整版都要传**）：

```
splayer-remix-3.1.1-remix.76-amd64.deb
splayer-remix-3.1.1-remix.76-x86_64.rpm
splayer-remix-3.1.1-remix.76-x86_64.AppImage
splayer-remix-3.1.1-remix.76-x64.tar.gz
splayer-remix-3.1.1-remix.76-full-amd64.deb
splayer-remix-3.1.1-remix.76-full-x86_64.rpm
splayer-remix-3.1.1-remix.76-full-x86_64.AppImage
splayer-remix-3.1.1-remix.76-full-x64.tar.gz
splayer-remix-3.1.1-remix.76-full-x86_64.flatpak
```

6. **Publish release**

### 方式 B：`gh` 命令行

```bash
gh release create v3.1.1-remix.76 \
  dist/splayer-remix-3.1.1-remix.76-amd64.deb \
  dist/splayer-remix-3.1.1-remix.76-x86_64.rpm \
  dist/splayer-remix-3.1.1-remix.76-x86_64.AppImage \
  dist/splayer-remix-3.1.1-remix.76-x64.tar.gz \
  dist-full/splayer-remix-3.1.1-remix.76-full-amd64.deb \
  dist-full/splayer-remix-3.1.1-remix.76-full-x86_64.rpm \
  dist-full/splayer-remix-3.1.1-remix.76-full-x86_64.AppImage \
  dist-full/splayer-remix-3.1.1-remix.76-full-x64.tar.gz \
  dist-full/splayer-remix-3.1.1-remix.76-full-x86_64.flatpak \
  --title "3.1.1-remix.76" --notes-file docs/CHANGELOG-remix.md
```

## 5. README 建议内容

- 项目定位（Linux 兼容修改版）
- 与原版的差异表（见 `docs/VARIANTS.md`）
- 下载指引（哪个发行版下哪个包）
- 快速安装命令
- 文档索引（结构 / 构建 / 发布 / 版本 / 使用）
- 协议声明：AGPL-3.0，保留原作者署名

## 6. 可选：搭建 APT 软件源

如果你有自己的服务器或 GitHub Pages，可以生成一个简单的 apt 源。

```bash
mkdir -p repo/pool/main
cp dist/*.deb repo/pool/main/
cd repo
dpkg-scanpackages pool/main /dev/null > Packages
gzip -k Packages
```

目录结构：

```
repo/
├── pool/main/*.deb
├── Packages
└── Packages.gz
```

用户添加源：

```bash
echo "deb [trusted=yes] https://<你的域名>/repo ./" | sudo tee /etc/apt/sources.list.d/splayer-remix.list
sudo apt update
sudo apt install splayer-remix
```

> 生产环境建议对 Release 文件做 GPG 签名并配置 `InRelease`，避免 `[trusted=yes]`。

## 7. 可选：搭建 RPM 仓库

```bash
sudo dnf install createrepo_c
mkdir -p repo/rpm
cp dist/*.rpm repo/rpm/
createrepo_c repo/rpm
```

用户配置 `/etc/yum.repos.d/splayer-remix.repo` 指向该目录即可。

## 8. 发布检查清单

- [ ] 版本号已更新
- [ ] `pnpm typecheck` 通过
- [ ] 兼容版 + 完整版两套产物齐全
- [ ] Flatpak 已生成（如需要）
- [ ] 文件名包含版本号与 `full` 标识
- [ ] Release 说明包含：新功能、修复、已知问题
- [ ] tag 与版本号一致
- [ ] LICENSE / NOTICE 未被删除

## 9. 注意事项

- **不要把 `dist/`、`dist-full/` 提交进仓库**，它们会让仓库膨胀到数十 GB。
  本项目已把它们加入 `.gitignore`。
- 仓库历史在 `remix.76` 时压缩为一次基线提交（此前包含大量二进制产物），
  之后请保持正常的多次小提交。
- 发布产物上传到 GitHub Release，而不是提交到 git。
