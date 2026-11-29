# 抖音视频自动点赞Tampermonkey脚本

抖音官方原生快捷键通道实现，支持官方没有的睡眠定时功能。

## 特性

- 自动点赞当前正在观看的未点赞视频：推荐流、搜索页弹窗视频、首页精选。
- 为用户提供10秒作为操作缓冲。
- 脚本操作前确认人工操作状态，防止冲突干预。
- 今日刷视频ID数据可导出，方便用户分析（只保留一天）。
- 睡眠定时功能：快捷预设 + 自定义时间写入。

## ⚠️温馨提示

抖音会根据「喜欢」优化推荐，脚本连续点赞可能改变你后续刷到的内容，影响程度因人而异，介意请谨慎使用！

## 安装教程

1. 安装 [Tampermonkey](https://www.tampermonkey.net/) 浏览器扩展（Chrome、Edge、Firefox 等）。
2. 点击下方链接，Tampermonkey 弹出安装确认页后，点击「安装」。

   [点击安装脚本](https://raw.githubusercontent.com/akunqwq/douyin-auto-like/main/douyin-auto-like.user.js)

## 开发

源码按模块拆分为 `src/` 目录，运行 `node build.js` 合并生成最新安装文件。

```
src/
├── header.txt       # UserScript 元数据头
├── config.js        # 选择器与时间配置
├── utils.js         # 通用工具函数
├── state.js         # 全局状态与存储读取
├── platform.js      # 抖音页面识别
├── records.js       # 当日刷视频记录与导出
├── auto-like.js     # 自动点赞核心逻辑
├── sleep-timer.js   # 睡眠定时
├── ui/              # 面板样式、结构与交互
└── init.js          # 初始化与事件注册
```

## 面板交互决策

面板形态与可见性是两个正交状态：`AppState.collapsed` 管展开/收起，`AppState.panelHidden` 管是否隐藏。隐藏只切换 CSS class，不碰形态，所以菜单「显示面板」无需记录隐藏前状态就能原样恢复。`panelHidden` 不持久化（刷新即显示），位置则持久化。

否决的方案：

- 单一 `panelState` 三态枚举：把形态和可见性绑成一条线，隐藏后想恢复形态就得额外存 `previousState`，凭空多一套状态恢复逻辑。
- 让 × 继续承担收起：关闭语义含糊，且用户没有「完全退出视觉区域」的入口。现在 ─ 收起、× 隐藏、菜单命令负责重新显示。
- 用页面悬浮按钮做重新显示入口：隐藏状态下页面不该再留任何元素，Tampermonkey 菜单命令零侵入。键盘快捷键留待后续，需先解决输入框焦点与抖音自身快捷键冲突。

位置踩坑（现象 → 根因 → 处理）：

- clamp 后面板从右上角跳到左上角：默认位置是 CSS `right/top`，拖拽后是内联 `left/top`，直接 clamp `style.left` 会读到空值。mount 时用 `getBoundingClientRect()` 把 CSS 定位一次性转成绝对坐标，之后统一只处理 `left/top`。
- 隐藏期间 resize，显示后位置没被校正：`display:none` 下 `offsetWidth/offsetHeight` 为 0。clamp 跳过隐藏态，`showPanel` 移除 class 后再执行一次。

## 免责声明

本项目仅用于个人学习与浏览器自动化实验。脚本通过浏览器端操作触发交互，不请求抖音官方接口。

自动化操作可能违反目标网站的用户协议，请在使用前自行了解相关规则，并评估相应风险。请勿用于刷量、养号等商业用途。使用本脚本产生的任何损失，由使用者自行承担。

## 说明

脚本主要面向抖音大屏沉浸式场景，如：推荐流、搜索弹窗视频、精选视频场景；

## 最后

如果本脚本对你有帮助，那就请点个start && issue 吧！

## MIT许可证

本项目采用 [MIT License](LICENSE) 许可。
