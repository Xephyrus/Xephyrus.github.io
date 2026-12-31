# Vendored demo libraries

这些文件只被部分 `public/lab/<slug>/play/index.html` 里的旧实验使用，不会被站点主页面加载。例如心跳 Tab、浏览器份额、标签云等仍引用此处；`music-player` 等较新实验使用原生 ESM，不依赖本目录。

| 文件 | 版本 | 许可证 | 来源 |
|---|---|---|---|
| `vue.min.js` | Vue 2.6.12 | MIT | https://github.com/vuejs/vue |
| `echarts.min.js` | ECharts 5.x | Apache-2.0 | https://github.com/apache/echarts |

Vue 2 已停止维护，仅作为旧 demo 的运行依赖保留；新实验应优先原生 ESM / Web API，不要再增加对 Vue 2 的依赖。

