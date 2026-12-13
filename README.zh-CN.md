# PostAtlas

[English](README.md) · [产品规格 v1.0](docs/spec.md) · [资料来源](packages/postal-data/SOURCES.md)

PostAtlas 是一个纯前端邮政查询工具。选择寄出地、目的地、类型和重量，即可比较邮资与交寄方式。展开服务可查看尺寸、附加费和官方依据。

[打开网站](https://postatlas.pages.dev/zh-cn/) · [日本寄中国明信片](https://postatlas.pages.dev/zh-cn/?from=JP&to=CN&kind=card)

[GitHub Pages 备用站](https://aceykn.github.io/PostAtlas/zh-cn/)单独发布，版本可能落后于主站。

邮政目录覆盖 249 个国家和地区，单独记录特殊邮区。各寄出地可查的产品、目的地和重量范围不同。仓库中的资费见[国内与跨境计价样例](packages/postal-data/samples.json)和[核对记录](packages/postal-data/audit.json)。

支持简体中文、繁体中文、英语、德语和日语。地址按目的地在本机排版，可直接复制、打印。完成离线缓存后可断网计价。选择参考币种后按日刷新汇率，断网时沿用带日期的快照。路线、资费和信封动效跟随系统的减少动态效果设置。暂未启用统计和定位。

使用 Node.js 24，在仓库根目录运行 `npm ci` 和 `npm run dev`。执行 `npm run build` 可生成静态站点。运行 `npm run release:check` 查看覆盖情况。 报告分别统计国内和国际业务，并区分联合国会员国与邮区。每项只统计当前计算器至少能返回一条正式报价的寄出地，不计参考资费、停寄与过期报价，也不代表实时收寄或全程追踪。未出现在计算器中的服务不等于邮政运营商不提供。

发布检查核对全球邮区清单、来源、数据指纹、复核期限及至少 30 个寄出地的计价样例。欢迎通过 GitHub Issues 提供运营商官方资费表、服务限制与实际计费样例。
