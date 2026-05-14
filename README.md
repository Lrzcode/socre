# Exam Grader - 阅卷评分系统

基于 Go + React 的在线考试阅卷评分系统，支持试卷管理、题目管理、考试批改与成绩统计。

## 技术栈

| 层级   | 技术                                |
| ------ | ----------------------------------- |
| 后端   | Go 1.19 + Gin + JSON 文件存储        |
| 前端   | React 18 + TypeScript + Vite + Tailwind CSS |
| 路由   | React Router v6                     |

## 项目结构

```
├── backend/                 # Go 后端
│   ├── main.go              # 入口，路由注册
│   ├── go.mod / go.sum      # Go 依赖
│   ├── database/            # 数据库层（JSON 文件）
│   ├── handlers/            # HTTP 请求处理
│   ├── models/              # 数据模型
│   └── services/            # 业务逻辑（批改）
├── frontend/                # React 前端
│   ├── src/
│   │   ├── main.tsx         # 入口
│   │   ├── App.tsx          # 路由配置
│   │   ├── api.ts           # API 调用封装
│   │   ├── types.ts         # TypeScript 类型定义
│   │   ├── Layout.tsx       # 页面布局
│   │   ├── PaperList.tsx    # 试卷列表
│   │   ├── PaperDetail.tsx  # 试卷详情/题目管理
│   │   ├── ExamSessions.tsx # 考试记录
│   │   ├── ExamPage.tsx     # 考试作答
│   │   ├── ResultPage.tsx   # 批改结果
│   │   └── StatsPage.tsx    # 成绩统计
│   ├── vite.config.ts       # Vite 配置（含 API 代理）
│   └── tailwind.config.js
└── .gitignore
```

## API 接口

### 试卷管理
| 方法   | 路径                          | 说明         |
| ------ | ----------------------------- | ------------ |
| POST   | `/api/papers`                 | 创建试卷     |
| GET    | `/api/papers`                 | 获取试卷列表 |
| GET    | `/api/papers/:paperId`        | 获取试卷详情 |
| PUT    | `/api/papers/:paperId`        | 更新试卷     |
| DELETE | `/api/papers/:paperId`        | 删除试卷     |
| GET    | `/api/papers/:paperId/stats`  | 试卷统计     |

### 题目管理
| 方法   | 路径                                       | 说明         |
| ------ | ------------------------------------------ | ------------ |
| POST   | `/api/papers/:paperId/questions`           | 添加题目     |
| GET    | `/api/papers/:paperId/questions`           | 获取题目列表 |
| PUT    | `/api/papers/:paperId/questions/:id`       | 更新题目     |
| DELETE | `/api/papers/:paperId/questions/:id`       | 删除题目     |

### 考试与批改
| 方法   | 路径              | 说明         |
| ------ | ----------------- | ------------ |
| POST   | `/api/exams`      | 创建考试记录 |
| GET    | `/api/exams`      | 获取考试列表 |
| GET    | `/api/exams/:id`  | 获取考试详情 |
| POST   | `/api/grade`      | 提交批改     |

## 快速开始

### 环境要求

- **Go** 1.19+
- **Node.js** 18+（推荐 20+）

### 1. 启动后端

```bash
cd backend

# 安装依赖
go mod tidy

# 运行（默认端口 8080，数据文件 exam_grader.json）
go run main.go

# 或编译后运行
go build -o exam-grader.exe .
./exam-grader.exe
```

环境变量：

| 变量    | 默认值              | 说明           |
| ------- | ------------------- | -------------- |
| `PORT`  | `8080`              | 后端监听端口   |
| `DB_PATH` | `./exam_grader.json` | 数据文件路径   |

### 2. 启动前端

```bash
cd frontend

# 安装依赖
npm install

# 开发模式（默认端口 5173）
npm run dev
```

### 3. 访问

打开浏览器访问 **http://localhost:5173**

前端开发服务器已配置 API 代理，`/api` 请求会自动转发到后端 `http://localhost:8080`。

### 4. 生产构建

```bash
cd frontend
npm run build     # 输出到 dist/ 目录
npm run preview   # 预览生产构建
```

## 数据存储

系统使用 JSON 文件（`backend/exam_grader.json`）作为数据存储，无需额外安装数据库。
