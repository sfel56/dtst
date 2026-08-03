# 堆糖搜图

基于 [妖狐数据开放 API](https://api.yaohud.cn/doc/40) 的简洁图片搜索前端，适配 Cloudflare Pages 一键部署。

## 功能特性

- 关键词搜索堆糖高清图片，响应式网格展示
- 热门词快速搜索、每页数量切换（8/15/23）
- 本地分页浏览（接口 `page` 参数失效，见下方说明）、点击查看大图
- 随机一张：从已加载的搜索结果中随机抽取（接口 `type=text` 固定返回第一张且 `n` 参数被拒绝，故不复用接口）
- 加载中 / 空结果 / 错误状态提示

## API 说明

- 接口地址：`https://api.yaohud.cn/api/v5/duitang`
- 请求方式：`GET`，返回 `application/json`
- 请求参数：

| 参数 | 必填 | 说明 |
| ---- | ---- | ---- |
| key  | 是   | 接口密钥 |
| msg  | 是   | 搜索关键词 |
| page | 否   | 页码，默认 1 |
| num  | 否   | 每页数量，默认 15，最大 100 |
| type | 否   | `text` 时返回单张图片信息 |

- 返回结构：`data.data` 为图片数组，每项含 `Url`、`Msg`、`Width`、`Height`、`Add_Time`、`Pretty` 等字段。

## 已知 API 限制

- 接口的 `page` 参数实测失效：无论传 `page=1/2/5/99`，均返回同一批约 23 条数据（`num` 传 100 也只返回 23 条，为接口上限）
- 因此前端采用**本地分页**：一次请求拿满接口可返回的全部数据，缓存后在本地按每页数量切分展示，翻页不重复请求接口

## 本地运行

任意静态服务器即可，例如：

```bash
python3 -m http.server 8080
```

## 部署到 Cloudflare Pages

1. 将本目录推送到 GitHub 仓库
2. 登录 [Cloudflare Dashboard](https://dash.cloudflare.com) → Workers & Pages → 创建应用程序 → Pages
3. 选择「连接到 Git」，选择对应仓库
4. 构建配置：

   - 构建命令：`空`（纯静态，无需构建）
   - 输出目录：`/`（仓库根目录）

5. 点击「保存并部署」即可

## 配置说明

- API 密钥位于 `js/app.js` 顶部 `API_KEY` 常量，需更换时直接修改即可
- 堆糖 CDN 存在防盗链：图片请求带外部 Referer 会被 302 重定向到堆糖首页。已通过给 `<img>` 设置 `referrerpolicy="no-referrer"` 解决，无需后端代理
- `_headers` 文件为 Cloudflare Pages 自定义响应头（安全头与缓存策略）
- 接口已开放 CORS（`Access-Control-Allow-Origin: *`），前端可直接跨域调用
