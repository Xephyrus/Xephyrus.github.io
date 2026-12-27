/**
 * 效果实验室索引。
 *
 * 每个 demo 都有一套独立的静态页面（public/lab/<slug>/play/index.html），
 * Astro 只负责外层导航、说明与静态截图，这样旧 demo 的
 * CSS / Vue / ECharts 不会和站点样式互相污染。
 */

export interface Demo {
  slug: string;
  index: string;
  title: string;
  subtitle: string;
  description: string;
  category: string;
  year: string;
  stack: string[];
  /** 实现要点，显示在详情页 */
  notes: string[];
  /** 首页/实验室卡片使用的缩略图（720×450） */
  preview: string;
  /** 详情页大图（1280×800，懒加载） */
  screenshot: string;
}

export const demos: Demo[] = [
  {
    slug: "heartbeat-tab",
    index: "01",
    title: "心跳 Tab 导航",
    subtitle: "用一条 SVG 心跳线连接底部 Tab",
    description:
      "点击底部 Tab 时，一条心电图般的折线从当前项跳到目标项，配合 clip 擦除动画；上方的 iOS 图标网格全部由 CSS 绘制。",
    category: "交互 / 移动端",
    year: "2022",
    stack: ["Vue 2", "SVG polyline", "CSS 图标"],
    notes: [
      "按 Tab 的左右位置动态生成 polyline 顶点：每 100px 一段，中间插入 45 → 60 → 10 → 70 的心跳折线。",
      "用 rect() 作为 SVG clip 做横向擦除，再通过 transition 把 clip 从起点推到终点；点击期间加锁，避免连续切换打断状态。",
      "图标网格没有使用图片：圆角、线性渐变、box-shadow 和伪元素拼出电话、Safari、相机等二十多个图标。",
    ],
    preview: "/lab/thumbs/heartbeat-tab.webp",
    screenshot: "/lab/previews/heartbeat-tab.webp",
  },
  {
    slug: "browser-share",
    index: "02",
    title: "浏览器市场份额",
    subtitle: "ECharts 柱状图 + 南丁格尔玫瑰图",
    description:
      "把 2023 年 1 月的桌面 / 移动浏览器份额做成可视化：柱状图看排名，玫瑰图看占比，浏览器图标通过 image:// 注入图例。",
    category: "数据可视化",
    year: "2023",
    stack: ["ECharts 5", "Vue 2", "富文本 label"],
    notes: [
      "柱状图使用自定义 label formatter + rich text，把排名数字、浏览器名和百分比排成三列。",
      "玫瑰图用 ECharts 的 image:// 协议加载本地浏览器 logo，图例和扇区可以共用同一套图标数据。",
      "所有浏览器数据都来自 StatCounter，图表在窗口 resize 时调用 myChart.resize() 重新布局。",
    ],
    preview: "/lab/thumbs/browser-share.webp",
    screenshot: "/lab/previews/browser-share.webp",
  },
  {
    slug: "slide",
    index: "03",
    title: "卡片式下载页",
    subtitle: "堆叠卡片的 scale / blur / translate",
    description:
      "把 Windows、macOS、Linux、Android、iOS 五个下载入口做成可切换的堆叠卡片，当前卡片居中，其余卡片按距离缩放、模糊并退到两侧。",
    category: "交互 / 布局",
    year: "2021",
    stack: ["Vue 2", "CSS 变量", "3D 变换"],
    notes: [
      "每张卡片的 --index-from-selected、--scale、--blur、--opacity、--z-index 都由当前选中项计算，CSS 只负责过渡。",
      "切换时同时更新卡片层级和位移，形成类似 Cover Flow 的堆叠效果；移动端会隐藏大面积背景装饰。",
      "顶部切换条带自动播放进度，点击任意卡片或平台图标都会重新开始计时。",
    ],
    preview: "/lab/thumbs/slide.webp",
    screenshot: "/lab/previews/slide.webp",
  },
  {
    slug: "payment-app",
    index: "04",
    title: "移动端支付界面",
    subtitle: "深色卡片 + 磨砂玻璃 + 底部 Tab",
    description:
      "一个 420px 宽的移动端钱包界面：深蓝卡片、斜切色块、半透明信息条、交易列表与固定底部 Tab，点击 Savings 还能进入收入详情页。",
    category: "UI / 移动端",
    year: "2021",
    stack: ["Vue 2", "Flexbox", "Sticky"],
    notes: [
      "卡片右侧用两个绝对定位色块 + 斜切装饰条制造层次，底部信息条用 linear-gradient 和 1px 高光模拟玻璃。",
      "交易列表使用 flex 三列布局，金额右对齐；底部 Tab 用 position: sticky 固定在视口底部。",
      "两个页面通过 ./income.html 互相跳转，演示了纯静态多页面的移动端流程。",
    ],
    preview: "/lab/thumbs/payment-app.webp",
    screenshot: "/lab/previews/payment-app.webp",
  },
  {
    slug: "tag-cloud",
    index: "05",
    title: "3D 标签云",
    subtitle: "Fibonacci 球面 + 鼠标方向旋转",
    description:
      "18 个技术关键词均匀分布在一个球面上，鼠标移动的方向和距离决定旋转轴与角速度，靠近屏幕的标签会放大、变亮。",
    category: "数学 / 动效",
    year: "2022",
    stack: ["Fibonacci Sphere", "旋转矩阵", "requestAnimationFrame"],
    notes: [
      "用黄金角在球面上生成均匀点：y 从 1 到 -1 均分，半径由 sqrt(1 - y²) 得出，避免两极堆积。",
      "每一帧把球面点乘以绕任意轴的旋转矩阵，再把 x/y 映射成 translate，把 z 映射成 scale 和 opacity。",
      "鼠标位置只改变旋转轴和速度，不直接改角度，所以标签云会带着惯性继续转，而不是被光标硬拽。",
    ],
    preview: "/lab/thumbs/tag-cloud.webp",
    screenshot: "/lab/previews/tag-cloud.webp",
  },
  {
    slug: "iphone",
    index: "06",
    title: "纯 CSS iPhone 摄像头",
    subtitle: "渐变、内阴影与伪元素堆出的镜头模组",
    description:
      "没有一张图片：iPhone 背板的玻璃质感、三颗镜头、闪光灯、麦克风和侧键，全部由 CSS 渐变、box-shadow 与伪元素组成。",
    category: "CSS 图形",
    year: "2023",
    stack: ["CSS 渐变", "box-shadow", "伪元素"],
    notes: [
      "背板用两层 45° 线性渐变叠加，外层再加 blur(10px) 的 .back-glass 模拟磨砂玻璃。",
      "每颗镜头由外圈、内圈、镜片和两个高光点组成，用 radial-gradient + inset box-shadow 做景深。",
      "整机用 transform: scale(0.5) 缩小展示，布局尺寸仍然按 600×1200 设计，便于继续调整比例。",
    ],
    preview: "/lab/thumbs/iphone.webp",
    screenshot: "/lab/previews/iphone.webp",
  },
  {
    slug: "virtual-nav",
    index: "07",
    title: "虚拟导航 & 黏性布局",
    subtitle: "滚动监听 + sticky 分类头 + 图片懒加载",
    description:
      "左右两栏的移动端点单界面：左侧分类导航跟随右侧滚动高亮，分类标题吸顶，商品封面通过 IntersectionObserver 懒加载。",
    category: "交互 / 滚动",
    year: "2022",
    stack: ["Vue 2", "IntersectionObserver", "position: sticky"],
    notes: [
      "右侧 main 是独立滚动容器，滚动时计算每个 dt 的位置，把最近的一个分类同步到左侧导航。",
      "分类标题使用 position: sticky，滚动到顶部时自动吸住；点击左侧导航则滚动到对应分类。",
      "v-lazyload 指令用 IntersectionObserver 监听封面，进入视口才写入 src，离开后自动 unobserve。",
    ],
    preview: "/lab/thumbs/virtual-nav.webp",
    screenshot: "/lab/previews/virtual-nav.webp",
  },
  {
    slug: "glitch-404",
    index: "08",
    title: "Glitch 404",
    subtitle: "clip-path 切片的故障文字",
    description:
      "一个纯 CSS 的故障艺术 404：文字主体轻微抖动，::before / ::after 复制两份文本，用 clip-path 分别截取上下片段并错位。",
    category: "CSS 动效",
    year: "2021",
    stack: ["clip-path", "keyframes", "伪元素"],
    notes: [
      "主体每 1s 做一次 2px 的位移和轻微 skew，模拟信号不稳。",
      "两个伪元素各自裁剪 0–33% 和 67–100% 的文本，再用不同的动画时长做上下错位。",
      "在 prefers-reduced-motion: reduce 下关闭所有动画，保留完整的 404 文本。",
    ],
    preview: "/lab/thumbs/glitch-404.webp",
    screenshot: "/lab/previews/glitch-404.webp",
  },
  {
    slug: "music-player",
    index: "09",
    title: "SoundCloud 风格播放器",
    subtitle: "波形进度条 + 时间轴评论 + 底部迷你条",
    description:
      "复刻 SoundCloud 听歌页的核心界面：彩色 Hero、橙色大播放键、可拖拽波形、时间戳评论标记，以及固定在底部的迷你播放器。",
    category: "音频 / UI",
    year: "2026",
    stack: ["ESM (.mjs)", "Web Audio", "Media Session"],
    notes: [
      "<audio> → MediaElementSource → GainNode；play/pause 用 ~20–25ms linearRamp，rAF 对齐 AudioContext.currentTime，token/busy 取消连点旧序列。",
      "WaveformPainter 缓存 unplayed/buffered/played 三层，播放帧只 drawImage+clip；峰值 skeleton→morph；缓冲跟 audio.buffered。",
      "Media Session、localStorage 音量记忆、↑↓ 调音量；seek duck/unduck；空格与 ←/→ 控制播放。",
    ],
    preview: "/lab/thumbs/music-player.webp",
    screenshot: "/lab/previews/music-player.webp",
  },
];

export const getDemo = (slug: string): Demo | undefined =>
  demos.find((demo) => demo.slug === slug);

