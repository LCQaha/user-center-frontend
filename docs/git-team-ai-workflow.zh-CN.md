# 前端团队 Git 与高比例 AI 协作方案

## 1. 适用范围

本方案适用于 `usercenter-web` 前端项目，目标是在 AI 承担较多编码工作的情况下，仍然保证：

- 每项变更都有明确负责人；
- 每个 Commit 可理解、可验证、可回退；
- AI 不越过项目架构、依赖和生成代码边界；
- 界面、交互、类型、测试和构建均经过人工验收；
- `main` 始终保持稳定、可构建和可交付。

AI 是开发工具，不是代码责任主体。Commit 作者、Pull Request 作者和 Reviewer 对最终进入仓库的代码负责。

## 2. 当前项目基线

### 2.1 技术基线

- React 19
- TypeScript 严格模式
- Umi Max 4
- Ant Design 6
- ProComponents 3
- Vitest
- Biome
- npm 与 `package-lock.json`
- Node.js 22.22.2 或更高版本

### 2.2 Git 现状

截至本方案创建时：

- 仓库已有一个初始化 Commit：`chore: initialize project`。
- 当前分支名称为 `master`。
- 尚未配置远程仓库。
- 登录、注册、用户搜索、安全设置、路由、代理、国际化、测试和接口代码存在大量未提交修改。
- 当前修改直接位于主分支工作区，必须先转移到任务分支，不能直接提交到主分支。
- `src/services/ant-design-pro/` 中存在修改；该目录属于 OpenAPI 生成代码，必须确认修改来自 `npm run openapi`，禁止人工或 AI 直接编辑。

## 3. 管理模型

当前项目采用轻量级团队工作流：

```text
main + 短期任务分支 + Pull Request + CI + 人工 Review
```

流程如下：

```text
建立任务和验收标准
        ↓
从最新 main 创建任务分支
        ↓
AI 按小任务生成代码
        ↓
开发者检查差异并执行分级验证
        ↓
按逻辑单元创建 Commit
        ↓
Push 并创建 Pull Request
        ↓
CI + 代码审查 + 视觉验收
        ↓
Squash Merge 到 main
        ↓
删除任务分支
```

项目规模扩大并出现多个并行发布版本后，才考虑增加 `release/*` 和 `hotfix/*`。当前不设置长期 `develop` 分支。

## 4. 团队职责

| 角色 | 主要职责 |
| --- | --- |
| 技术负责人 | 保护 `main`、确定架构和依赖、维护 CI、处理高风险变更 |
| 任务负责人 | 编写任务和验收标准、约束 AI 范围、检查全部差异、提交代码 |
| Code Reviewer | 审查实现、类型、状态管理、接口、安全和可维护性 |
| UI Reviewer | 检查视觉、响应式、交互状态、文案和可访问性 |
| AI | 在明确边界内生成实现、测试和文档，不自行决定合并和发布 |
| CI | 自动执行安装、静态检查、类型检查、测试和构建 |

普通页面可以由一名 Code Reviewer 同时承担 UI Review。认证、权限、路由、请求层、依赖和构建配置变更建议至少两人批准。

## 5. 分支规范

### 5.1 分支类型

| 分支 | 用途 | 示例 |
| --- | --- | --- |
| `main` | 稳定、可交付代码 | `main` |
| `feat/*` | 新页面、新交互、新能力 | `feat/web-101-login-page` |
| `fix/*` | 缺陷修复 | `fix/web-102-login-redirect` |
| `refactor/*` | 不改变行为的重构 | `refactor/web-103-request-layer` |
| `test/*` | 测试建设 | `test/web-104-auth-pages` |
| `docs/*` | 文档 | `docs/web-105-local-startup` |
| `chore/*` | 仓库与工具维护 | `chore/web-106-node-version` |
| `build/*` | 依赖和构建 | `build/web-107-upgrade-antd` |
| `ci/*` | 持续集成 | `ci/web-108-quality-gates` |
| `hotfix/*` | 线上紧急修复 | `hotfix/web-201-login-crash` |

分支名称采用：

```text
<type>/<issue-id>-<short-description>
```

要求：

- 使用小写英文；
- 单词使用短横线连接；
- 一个分支只对应一个任务；
- 不使用 `dev1`、`new-page`、`ai-code` 等模糊名称；
- 不按开发者姓名建立长期个人分支。

## 6. 当前仓库的立即处理方案

当前未提交修改不能继续停留在主分支工作区。建议先执行：

```powershell
git status
git branch -m main
git switch -c feat/web-100-user-center-integration
git branch --show-current
```

创建分支不会丢失当前未提交修改，修改会随工作区进入新分支。执行后应确认当前分支为：

```text
feat/web-100-user-center-integration
```

然后把当前大批修改按逻辑拆分，而不是一次提交：

1. 登录和注册页面及公共认证组件；
2. 用户搜索页面；
3. 安全设置页面；
4. 路由、代理、运行时状态和请求错误处理；
5. 国际化文案；
6. 自动化测试；
7. OpenAPI 配置和重新生成的接口代码；
8. `package.json` 与 `package-lock.json` 中经过确认的依赖或脚本变更。

每组文件应分别执行：

```powershell
git add <本组相关文件>
git diff --cached --stat
git diff --cached
git commit -m "<符合规范的提交说明>"
```

如果各组代码存在强依赖，可以减少 Commit 数量，但不得把无关功能、依赖升级和大范围格式化混在一个 Commit 中。

## 7. AI 编程控制原则

### 7.1 AI 交互不等于提交点

不得按照“AI 回答一次就 Commit 一次”管理历史，也不得等到整个页面体系全部完成后才首次 Commit。

提交点应满足：

> AI 完成一个可独立理解、可验证、可回退的最小逻辑单元，任务负责人完成检查后创建 Commit。

例如，“完成登录页”应拆分为：

- 登录表单结构和校验；
- 登录接口接入和状态处理；
- 登录成功跳转；
- 错误提示和异常状态；
- 测试和国际化。

### 7.2 AI 每次任务必须有边界

向 AI 分配任务时至少提供：

- 任务编号；
- 修改目标；
- 允许修改的目录；
- 禁止修改的目录；
- 接口契约；
- UI 和交互要求；
- 验收命令；
- 完成后停止的要求。

推荐提示模板：

```text
任务：WEB-101，实现账号登录表单。

允许修改：
- src/pages/user/login/
- 对应测试文件
- 必要的国际化文件

禁止修改：
- config/
- package.json 和 package-lock.json
- src/services/ant-design-pro/
- 与登录无关的页面

验收标准：
1. 账号和密码必填。
2. 提交期间按钮进入 loading。
3. 登录失败展示后端错误。
4. 登录成功更新 initialState 并跳转。
5. 补充正常、失败和重复提交测试。

完成后停止，不执行 Commit。请列出修改文件、测试结果、风险和建议的 Commit 信息。
```

### 7.3 AI 必须停止的情况

出现下列情况时，AI 应停止并由任务负责人确认：

- 需要新增或升级依赖；
- 需要修改路由、权限或全局请求层；
- 接口契约与后端不一致；
- 需要删除页面或大量文件；
- 需要运行 `npm run simple`；
- 需要修改 OpenAPI 生成代码；
- 需要大范围重构；
- 任务描述存在多种合理解释；
- 预计修改范围明显超过原任务。

## 8. 项目专属 AI 边界

### 8.1 生成代码

禁止直接编辑：

```text
src/services/ant-design-pro/
```

接口变化应修改 OpenAPI 来源或配置，然后执行：

```powershell
npm run openapi
```

生成前必须确保工作区已有安全检查点，生成后检查：

```powershell
git status
git diff --stat
git diff -- src/services/ant-design-pro
```

生成代码应单独提交：

```text
chore(api): 根据后端契约重新生成用户接口客户端
```

任务负责人不必逐字符审查可信生成器的机械输出，但必须审查生成来源、命令、文件范围、类型变化和调用方影响。

### 8.2 Ant Design API

AI 编写 Ant Design 组件前必须先查询当前版本 API：

```powershell
npx antd info Form
npx antd info Table
```

不得依赖 AI 对旧版本 API 的记忆。提交前必须执行：

```powershell
npx antd lint ./src
```

### 8.3 格式化工具

项目只使用 Biome，不引入 ESLint 或 Prettier。AI 不得为了当前任务顺带格式化无关目录。

允许执行：

```powershell
npm run biome
```

但执行前后必须检查差异范围；如果产生大量无关修改，应撤销无关部分，不得混入业务 Commit。

### 8.4 依赖管理

AI 不得未经批准执行安装命令。新增依赖前必须说明：

- 现有依赖为什么不能满足需求；
- 新依赖的用途和维护状态；
- 包体积影响；
- 浏览器兼容性；
- 安全和许可证风险；
- 是否存在更简单的内部实现。

团队统一使用 npm：

```powershell
npm install <package>
```

依赖变更必须同时提交：

```text
package.json
package-lock.json
```

禁止提交 `yarn.lock` 或切换到其他包管理器。

### 8.5 不可逆操作

`npm run simple` 属于不可逆项目简化操作。执行前必须：

1. 创建独立分支；
2. 保证工作区干净；
3. 创建可恢复 Commit；
4. 获得技术负责人批准；
5. 执行后完成全量构建和人工回归。

## 9. 前端分级验证标准

AI 占比较高时，不能只以“页面能打开”作为验收标准。

### 9.1 一级：文档和低风险样式

适用于文案、局部样式和测试文档：

```powershell
npm run biome:lint
npm run tsc
```

同时人工确认受影响页面的视觉结果。

### 9.2 二级：组件和普通页面

适用于表单、列表、弹窗和普通页面逻辑：

```powershell
npm run lint
npm run test
npx antd lint ./src
```

人工验证至少包括：

- 默认状态；
- loading 状态；
- 空数据状态；
- 错误状态；
- 成功状态；
- 重复点击；
- 键盘操作和焦点；
- 目标屏幕尺寸。

### 9.3 三级：高风险基础设施

适用于登录、权限、路由、全局状态、请求层、依赖、构建和 OpenAPI 生成：

```powershell
npm ci
npm run lint
npm run test
npm run build
npx antd lint ./src
npm run doctor
```

还必须完成：

- 关键页面人工回归；
- 登录和退出链路验证；
- 401、403、500 和网络错误验证；
- 路由权限验证；
- 构建产物启动验证；
- `package.json` 与锁文件差异检查；
- 两名 Reviewer 批准。

## 10. 视觉验收规范

前端 Commit 通过类型检查和测试，不代表视觉结果正确。页面类 Pull Request 必须提供截图或录屏。

建议至少验证：

| 场景 | 建议尺寸 |
| --- | --- |
| 桌面端 | 1440 × 900 |
| 小型桌面或平板横屏 | 1024 × 768 |
| 移动端（如果页面支持） | 375 × 812 |

检查内容：

- 布局是否溢出；
- 文案是否截断；
- 表单校验是否清晰；
- loading 是否阻止重复提交；
- 空状态和错误状态是否完整；
- 焦点、Tab 顺序和键盘提交是否可用；
- 颜色和对比度是否可辨认；
- 中英文长度变化是否破坏布局；
- 浏览器控制台是否出现错误和警告。

## 11. 国际化管理

项目包含多个语言目录。AI 可以辅助生成翻译，但任务负责人必须确认：

- 新增 key 命名一致；
- 默认文案准确；
- 所有要求支持的语言均有处理；
- 不直接把中文复制到全部语言文件；
- 删除功能时同步清理本次变更产生的废弃 key；
- 菜单路由名称与 `menu.xxx` key 对应。

国际化可以独立提交：

```text
feat(i18n): 补充登录和注册页面文案
```

## 12. Commit 规范

项目已经启用 Conventional Commits。格式为：

```text
<type>(<scope>): <description>
```

推荐类型：

| 类型 | 含义 | 示例 |
| --- | --- | --- |
| `feat` | 新功能 | `feat(auth): 实现账号登录页面` |
| `fix` | 缺陷修复 | `fix(auth): 修复登录成功后重复跳转` |
| `refactor` | 不改变行为的重构 | `refactor(request): 统一错误转换逻辑` |
| `test` | 测试 | `test(auth): 补充登录失败场景测试` |
| `docs` | 文档 | `docs: 增加前端本地启动说明` |
| `style` | 不改变行为的样式调整 | `style(login): 修正移动端表单间距` |
| `build` | 依赖和构建 | `build: 升级 Umi Max` |
| `chore` | 工具和生成文件 | `chore(api): 重新生成接口客户端` |
| `ci` | 持续集成 | `ci: 增加前端质量门禁` |
| `perf` | 性能优化 | `perf(search): 减少用户列表重复渲染` |

建议 scope：`auth`、`user`、`search`、`settings`、`request`、`routes`、`i18n`、`api`、`config`。

禁止使用：

```text
update
修改页面
AI 生成代码
fix bug
终于能用了
```

是否使用 AI 不应替代提交目的。团队可以在 Pull Request 中记录 AI 使用范围，但 Commit 信息仍应描述代码变化。

## 13. 详细案例：AI 主导开发登录页面

任务：

```text
WEB-101 完成账号登录页面并接入后端接口
```

### 13.1 创建分支

```powershell
git switch main
git pull --ff-only
git switch -c feat/web-101-login-page
```

### 13.2 第一阶段：行为测试

先让 AI 根据验收标准补充：

- 账号必填；
- 密码必填；
- 提交 loading；
- 登录失败提示；
- 登录成功跳转；
- 防止重复提交。

人工检查测试是否验证用户可见行为，而不是只验证内部实现。

```powershell
npm run test -- src/pages/user/login/login.test.tsx
git add src/pages/user/login/login.test.tsx
git diff --cached
git commit -m "test(auth): 补充登录页面交互场景测试"
```

### 13.3 第二阶段：页面结构和校验

AI 只修改登录页面和必要公共组件，禁止顺带调整路由和依赖。

```powershell
npm run lint
npm run test -- src/pages/user/login/login.test.tsx
git add src/pages/user/login src/pages/user/components
git diff --cached
git commit -m "feat(auth): 实现账号登录表单和参数校验"
```

### 13.4 第三阶段：接口和状态处理

如果接口已由 OpenAPI 生成，页面调用生成客户端但不直接修改生成文件。完成 loading、错误信息、initialState 更新和跳转。

```powershell
npm run lint
npm run test -- src/pages/user/login/login.test.tsx
git add src/pages/user/login src/app.tsx src/requestErrorConfig.ts
git diff --cached
git commit -m "feat(auth): 接入账号登录接口和会话状态"
```

如果 `src/app.tsx` 或全局请求层的修改不属于登录所必需，应从暂存区移除并另建任务。

### 13.5 第四阶段：国际化和视觉

```powershell
git add src/locales src/pages/user/login
git diff --cached
git commit -m "feat(i18n): 补充登录页面国际化文案"
```

开发者在浏览器检查桌面和移动尺寸，保存正常、loading、错误状态截图。

### 13.6 分支完整验证

```powershell
npm run lint
npm run test
npm run build
npx antd lint ./src
git status
```

验证通过后推送：

```powershell
git push -u origin feat/web-101-login-page
```

这个分支可以保留多个验证点，但合并到 `main` 时推荐压缩为：

```text
feat(auth): 实现账号登录页面并接入后端
```

## 14. Pull Request 模板

```markdown
## 关联任务

WEB-101

## 修改目的

实现账号密码登录页面并接入后端登录接口。

## 修改范围

- 登录表单和校验
- 登录请求状态
- 错误提示
- 登录成功后的 initialState 更新和跳转
- 测试和国际化

## AI 使用说明

- AI 参与程度：高
- AI 主要生成：页面结构、表单逻辑、测试初稿和文案初稿
- 人工重点复核：接口契约、状态更新、跳转、安全、测试有效性和视觉结果
- 未允许 AI 修改：依赖、路由、OpenAPI 生成目录

## 验证结果

- [ ] `npm run lint`
- [ ] `npm run test`
- [ ] `npm run build`
- [ ] `npx antd lint ./src`
- [ ] 登录成功链路
- [ ] 登录失败链路
- [ ] 重复提交保护
- [ ] 桌面端视觉
- [ ] 移动端视觉（如适用）

## 截图或录屏

粘贴正常、loading、错误状态截图。

## 接口、路由和依赖影响

- 接口：POST /api/login/account
- 路由：无新增
- 依赖：无新增

## 风险与回退

说明可能风险以及回退本 Pull Request 后的影响。
```

AI 参与比例高时，Pull Request 必须明确写出 AI 修改范围和人工复核重点，不得只写“测试通过”。

## 15. Code Review 清单

### 15.1 代码审查

- 修改是否严格对应任务；
- 是否出现 AI 顺带重构；
- 是否重复实现现有组件和工具；
- TypeScript 类型是否准确，是否滥用 `any`、断言和可选链；
- React Hook 依赖是否正确；
- 是否产生重复请求、竞态或内存泄漏；
- loading、empty、error、success 状态是否完整；
- 表单是否防止重复提交；
- 服务端错误是否安全展示；
- 权限判断是否只依赖前端；
- 是否直接编辑生成代码；
- 是否误改依赖和锁文件；
- 测试是否真正覆盖行为；
- 是否存在无关格式化和删除。

### 15.2 UI 审查

- 是否符合现有 Ant Design Pro 风格；
- 是否使用现有 Token 和组件能力；
- 是否存在固定尺寸导致的溢出；
- 表单提示和按钮状态是否清晰；
- 响应式表现是否合理；
- 国际化长文案是否影响布局；
- 键盘和焦点操作是否可用；
- 控制台是否无错误和异常警告。

### 15.3 AI 特有审查

- AI 是否猜测了不存在的 API；
- 是否使用了旧版本 Ant Design 属性；
- 是否编造后端字段；
- 是否生成了看似完整但无断言价值的测试；
- 是否引入多余状态或过度抽象；
- 是否复制了大段相似组件；
- 是否隐藏错误或使用宽泛类型绕过检查；
- 是否修改了任务未授权的文件。

## 16. 同步 main 与解决冲突

开发期间 `main` 有新提交时：

```powershell
git status
git fetch origin
git switch main
git pull --ff-only
git switch feat/web-101-login-page
git merge main
```

解决冲突后必须重新执行对应级别的验证。国际化文件、路由、`package-lock.json` 和生成接口文件发生冲突时，不能让 AI 根据文本机械选择；必须根据来源重新生成或由负责人确认。

初期团队优先使用 `merge` 同步，不在多人共享分支上随意 rebase 和强制推送。

## 17. 合并策略

Pull Request 满足以下条件后才能合并：

- CI 全部通过；
- Reviewer 已批准；
- 页面变更有视觉证据；
- AI 使用范围已经说明；
- 所有审查意见已经处理；
- 不存在冲突；
- 不包含敏感信息；
- 依赖和生成文件变更已经专项检查。

普通功能和修复使用 **Squash and merge**。Pull Request 标题作为进入 `main` 的最终 Commit 信息。

合并后：

```powershell
git switch main
git pull --ff-only
git branch -d feat/web-101-login-page
```

远程平台未自动删除分支时：

```powershell
git push origin --delete feat/web-101-login-page
```

## 18. CI 质量门禁

推荐 Pull Request CI 按顺序执行：

```powershell
npm ci
npm run lint
npm run test
npm run build
npx antd lint ./src
```

CI 应使用项目规定的 Node.js 版本和 `npm ci`，不得在 CI 中自动修改锁文件。测试覆盖率可以逐步提高，但不得通过删除有效测试或排除核心目录来制造通过结果。

建议将以下路径标记为高风险审查区域：

```text
config/
src/app.tsx
src/access.ts
src/requestErrorConfig.ts
src/services/ant-design-pro/
package.json
package-lock.json
```

这些文件发生变化时，自动请求技术负责人审查。

## 19. 发布与紧急修复

正式发布从最新 `main` 创建带说明标签：

```powershell
git switch main
git pull --ff-only
git tag -a web-v0.1.0 -m "用户中心前端首个可用版本"
git push origin web-v0.1.0
```

线上紧急问题从 `main` 创建：

```powershell
git switch main
git pull --ff-only
git switch -c hotfix/web-201-login-crash
```

紧急修复仍然必须经过针对性测试、构建、Review 和 Pull Request，不得因为紧急而直接 Push `main`。

## 20. 日常节奏

开始工作：

```powershell
git switch main
git pull --ff-only
git status
git switch -c <任务分支>
```

每个 AI 小任务完成后：

```powershell
git status
git diff --stat
git diff
```

验证通过后：

```powershell
git add <本次相关文件>
git diff --cached
git commit -m "<规范说明>"
```

每日结束：

```powershell
git status
git push
```

建议节奏：

- 一个 AI 逻辑单元完成并验证后创建 Commit；
- 每天下班前 Push；
- 分支在 1～3 天内形成 Pull Request；
- 页面结构尚未稳定时尽早创建 Draft Pull Request；
- 合并后立即清理任务分支；
- 不让高 AI 占比成为降低 Review 标准的理由。

## 21. 团队强制规则

- 禁止直接向 `main` Push；
- 禁止未经人工检查提交 AI 代码；
- 禁止 AI 自行新增依赖；
- 禁止直接编辑 OpenAPI 生成目录；
- 禁止使用 ESLint、Prettier 替代 Biome；
- 禁止提交无法通过类型检查、测试或构建的代码；
- 禁止提交 `node_modules/`、`dist/`、`.umi/`、日志和本地配置；
- 禁止把无关格式化混入业务 Commit；
- 禁止用 `any`、`@ts-ignore` 或关闭规则掩盖问题；
- 禁止在共享分支强制 Push；
- 禁止在工作区不干净时执行不可逆脚本；
- 禁止以“AI 生成”为由跳过接口、视觉和交互验收。

最终原则：

> AI 负责在明确边界内提高实现效率；任务负责人负责检查全部变化；CI 负责执行一致的自动验证；Reviewer 负责独立确认代码、交互和风险；只有同时满足这些条件，代码才能进入 `main`。
