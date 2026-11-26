# 参数化蘑菇 · 三渲二造型实验室

根据 SVG 设计稿制作的实时三维角色原型，使用 Three.js，无构建步骤和运行时 CDN 依赖。

## 页面

- `index.html`：宽檐蘑菇与高帽蘑菇，可调菌盖宽高、饱满度、菌柄长度、粗细、腿长和倾斜。
- `characters.html`：前一版四只固定厚度角色，已修复倒角碎色块。
- `parametric.html`：早期花瓣宠物参数原型。

支持旋转查看、原稿纯色对比、平滑参数变化、PNG 保存和 GLB 导出。GLB 保留独立部件与当前参数；色块明暗导出为静态顶点颜色，不包含网页的动态参数控制器。

## 本地运行

在仓库根目录执行：

```sh
python -m http.server 5189
```

打开 http://localhost:5189 。请通过 HTTP 访问，浏览器通常不允许直接在 `file://` 下加载 ES 模块。

## GitHub Pages

此仓库按静态网站组织。发布来源为 `main` 分支的根目录，`.nojekyll` 用于关闭 Jekyll 处理。启用 Pages 后，后续向 `main` 推送会触发网页更新。

## 主要文件

- `mushroom-geometry.js`：由 SVG 轮廓生成饱满菌盖和圆截面菌柄，更新参数与表面标记。
- `mushrooms.js`：场景、相机、参数界面与模型导出。
- `cel.js`：三渲二色块、明暗边界抗锯齿和倒角法线处理。
- `mushrooms-original.svg` / `characters-original.svg`：原始角色素材。
- `vendor/` / `utils/`：Three.js 0.160.1 及官方 SVG 解析、GLB 导出工具。

Three.js 使用 MIT 许可证，版权声明保留在依赖文件中。角色 SVG 由项目提供。
