# 学习助手小程序 - 数据库配置说明

## 云数据库集合结构

### 1. words (单词表)

| 字段 | 类型 | 说明 |
|------|------|------|
| _id | String | 自动生成的唯一 ID |
| word | String | 单词文本 |
| phonetic | String | 音标 |
| meaning | String | 释义 |
| example | String | 例句（可选） |
| status | Number | 状态：0-新学，1-熟悉中，2-已熟悉，3-已掌握 |
| reviewCount | Number | 复习次数 |
| createDate | Date | 创建日期 |
| updateDate | Date | 更新日期 |

### 2. grammar (语法笔记表)

| 字段 | 类型 | 说明 |
|------|------|------|
| _id | String | 自动生成的唯一 ID |
| title | String | 标题 |
| category | String | 分类：noun/verb/adj/adv/sentence/other |
| summary | String | 摘要 |
| content | String | 详细内容 |
| example | String | 例句（可选） |
| createDate | Date | 创建日期 |
| updateDate | Date | 更新日期 |

### 3. plans (学习计划表)

| 字段 | 类型 | 说明 |
|------|------|------|
| _id | String | 自动生成的唯一 ID |
| title | String | 计划标题 |
| content | String | 计划内容 |
| dueDate | Date | 截止日期 |
| done | Boolean | 是否完成 |
| createDate | Date | 创建日期 |
| updateDate | Date | 更新日期 |

## 云开发配置步骤

1. 在微信开发者工具中，点击「云开发」按钮
2. 开通云开发环境（免费版即可）
3. 创建上述三个集合：words、grammar、plans
4. 设置数据库权限为「所有用户可读写」
5. 在 app.js 中会自动初始化云开发环境

## 本地测试

如未开通云开发，小程序会退化成本地存储模式。
