# PostAtlas

[English](README.md) · [产品规格 v1.0](docs/spec.md) · [资料来源](packages/postal-data/SOURCES.md)

PostAtlas 是一个纯前端邮政查询工具。选择寄出地、目的地、类型和重量，即可比较邮资与交寄方式。展开服务可查看尺寸、附加费和官方依据。

当前为开发预览。已录入日本、德国、英国的部分国内与国际信件和明信片费率，等待复核。支持五种界面语言、信件估重、地址指南和官方查件入口。暂未启用统计和定位。

使用 Node.js 24，在仓库根目录运行 `npm ci` 和 `npm run dev`。执行 `npm run build` 可生成静态站点。运行 `node scripts/release.mjs --report` 查看覆盖情况。

正式发布需要同时完成全球邮政基础目录审核和至少 30 个寄出地的计价审核。欢迎通过 GitHub Issues 提供运营商官方资费表、服务限制与实际计费样例。
