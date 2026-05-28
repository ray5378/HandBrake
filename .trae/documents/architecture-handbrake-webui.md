# HandBrake Web UI 技术架构文档

## 1. 系统架构

### 1.1 整体架构图
```mermaid
graph TB
    subgraph Frontend
        A[React SPA] --> B[React Router]
        A --> C[Zustand Store]
        A --> D[Tailwind CSS]
    end
    
    subgraph Backend
        E[Node.js Express] --> F[Authentication Middleware]
        E --> G[Job Controller]
        E --> H[File Controller]
        E --> I[Preset Controller]
        E --> J[User Controller]
    end
    
    subgraph Services
        K[HandBrake Service] --> L[Child Process]
        K --> M[Queue Manager]
        N[File Service]
        O[Preset Service]
    end
    
    subgraph Data
        P[SQLite Database] --> Q[better-sqlite3]
        R[JSON Config Files]
    end
    
    A -->|HTTP/REST| E
    E --> K
    E --> N
    E --> O
    E --> P
```

### 1.2 技术栈

| 层级 | 技术选型 | 版本 |
|------|---------|------|
| 前端框架 | React | 18.x |
| 前端路由 | React Router | 6.x |
| 状态管理 | Zustand | 4.x |
| UI 组件 | Headless UI | 2.x |
| CSS 框架 | Tailwind CSS | 3.x |
| 构建工具 | Vite | 5.x |
| 后端框架 | Express | 4.x |
| 数据库 | SQLite | 3.x |
| ORM | better-sqlite3 | 9.x |
| 认证 | jsonwebtoken | 9.x |
| 密码加密 | bcryptjs | 2.x |
| 文件上传 | multer | 1.x |
| 容器化 | Docker | 24.x |
| 基础镜像 | Alpine Linux | 3.x |

## 2. 项目结构

```
handbrake-webui/
├── docker/
│   ├── Dockerfile
│   ├── docker-compose.yml
│   └── nginx.conf
├── backend/
│   ├── src/
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   ├── jobController.js
│   │   │   ├── fileController.js
│   │   │   ├── presetController.js
│   │   │   └── userController.js
│   │   ├── middleware/
│   │   │   ├── auth.js
│   │   │   ├── errorHandler.js
│   │   │   └── validator.js
│   │   ├── services/
│   │   │   ├── handbrakeService.js
│   │   │   ├── queueService.js
│   │   │   ├── fileService.js
│   │   │   └── presetService.js
│   │   ├── models/
│   │   │   ├── database.js
│   │   │   └── schemas.js
│   │   ├── routes/
│   │   │   ├── auth.js
│   │   │   ├── jobs.js
│   │   │   ├── files.js
│   │   │   ├── presets.js
│   │   │   └── users.js
│   │   ├── utils/
│   │   │   ├── logger.js
│   │   │   └── helpers.js
│   │   ├── config/
│   │   │   └── index.js
│   │   └── app.js
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/
│   │   │   ├── layout/
│   │   │   ├── auth/
│   │   │   ├── files/
│   │   │   ├── jobs/
│   │   │   └── settings/
│   │   ├── pages/
│   │   │   ├── Login.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Files.jsx
│   │   │   ├── Transcode.jsx
│   │   │   ├── Jobs.jsx
│   │   │   ├── JobDetail.jsx
│   │   │   ├── Presets.jsx
│   │   │   └── Settings.jsx
│   │   ├── hooks/
│   │   ├── stores/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── package.json
│   ├── vite.config.js
│   └── tailwind.config.js
├── package.json (workspace)
└── README.md
```

## 3. API 设计

### 3.1 认证接口

#### POST /api/auth/register
注册新用户

**请求体:**
```json
{
  "username": "string",
  "password": "string"
}
```

**响应:**
```json
{
  "success": true,
  "data": {
    "token": "jwt_token",
    "refreshToken": "refresh_token",
    "user": {
      "id": "uuid",
      "username": "string"
    }
  }
}
```

#### POST /api/auth/login
用户登录

**请求体:**
```json
{
  "username": "string",
  "password": "string"
}
```

**响应:**
```json
{
  "success": true,
  "data": {
    "token": "jwt_token",
    "refreshToken": "refresh_token",
    "user": {
      "id": "uuid",
      "username": "string",
      "role": "admin|user"
    }
  }
}
```

#### POST /api/auth/refresh
刷新 Token

**请求体:**
```json
{
  "refreshToken": "string"
}
```

### 3.2 文件接口

#### GET /api/files
获取文件列表

**查询参数:**
- `directory`: 目录路径 (默认 /source)
- `page`: 页码 (默认 1)
- `limit`: 每页数量 (默认 20)

**响应:**
```json
{
  "success": true,
  "data": {
    "files": [
      {
        "name": "video.mp4",
        "path": "/source/video.mp4",
        "size": 1024000,
        "type": "video",
        "extension": ".mp4",
        "createdAt": "2024-01-01T00:00:00Z",
        "modifiedAt": "2024-01-01T00:00:00Z"
      }
    ],
    "pagination": {
      "total": 100,
      "page": 1,
      "limit": 20
    }
  }
}
```

#### GET /api/files/info
获取文件信息

**查询参数:**
- `path`: 文件路径

**响应:**
```json
{
  "success": true,
  "data": {
    "name": "video.mp4",
    "path": "/source/video.mp4",
    "size": 1024000,
    "duration": 3600,
    "video": {
      "codec": "h264",
      "width": 1920,
      "height": 1080,
      "fps": 30
    },
    "audio": [
      {
        "codec": "aac",
        "channels": 2,
        "language": "eng"
      }
    ]
  }
}
```

#### POST /api/files/upload
上传文件

**请求:** multipart/form-data
- `file`: 文件
- `directory`: 目标目录 (默认 /source)

### 3.3 转码任务接口

#### GET /api/jobs
获取任务列表

**查询参数:**
- `status`: 状态过滤 (queued/processing/completed/failed/cancelled)
- `page`: 页码
- `limit`: 每页数量

**响应:**
```json
{
  "success": true,
  "data": {
    "jobs": [
      {
        "id": "uuid",
        "sourceFile": "/source/video.mp4",
        "outputFile": "/output/video.mp4",
        "preset": "web-1080p",
        "status": "processing",
        "progress": 45,
        "createdAt": "2024-01-01T00:00:00Z",
        "startedAt": "2024-01-01T00:01:00Z",
        "completedAt": null
      }
    ],
    "pagination": {
      "total": 10,
      "page": 1,
      "limit": 20
    }
  }
}
```

#### POST /api/jobs
创建转码任务

**请求体:**
```json
{
  "sourceFile": "/source/video.mp4",
  "outputFile": "/output/video-encoded.mp4",
  "preset": "web-1080p",
  "customSettings": {
    "crf": 23,
    "audioCodec": "aac",
    "audioBitrate": 128
  }
}
```

#### GET /api/jobs/:id
获取任务详情

#### DELETE /api/jobs/:id
删除任务

#### POST /api/jobs/:id/cancel
取消任务

#### POST /api/jobs/:id/pause
暂停任务

#### POST /api/jobs/:id/resume
恢复任务

### 3.4 预设接口

#### GET /api/presets
获取预设列表

**响应:**
```json
{
  "success": true,
  "data": {
    "presets": [
      {
        "id": "uuid",
        "name": "Web 1080p",
        "description": "适合网页播放的 1080p 视频",
        "format": "mp4",
        "video": {
          "codec": "h264",
          "crf": 23,
          "preset": "medium",
          "width": 1920,
          "height": 1080
        },
        "audio": {
          "codec": "aac",
          "bitrate": 128,
          "channels": 2
        },
        "isBuiltIn": true
      }
    ]
  }
}
```

#### POST /api/presets
创建自定义预设

#### PUT /api/presets/:id
更新预设

#### DELETE /api/presets/:id
删除自定义预设

### 3.5 系统接口

#### GET /api/system/info
获取系统信息

**响应:**
```json
{
  "success": true,
  "data": {
    "handbrakeVersion": "1.7.0",
    "dockerVersion": "24.0.0",
    "uptime": 3600,
    "diskUsage": {
      "total": 1000000000000,
      "used": 500000000000,
      "free": 500000000000
    }
  }
}
```

#### GET /api/system/directories
获取目录映射信息

## 4. 数据模型

### 4.1 ER 图
```mermaid
erDiagram
    User ||--o{ Job : creates
    User {
        string id PK
        string username
        string password
        string role
        datetime createdAt
        datetime updatedAt
    }
    
    Job ||--|| Preset : uses
    Job {
        string id PK
        string userId FK
        string sourceFile
        string outputFile
        string presetId FK
        string status
        float progress
        text errorLog
        datetime createdAt
        datetime startedAt
        datetime completedAt
    }
    
    Preset {
        string id PK
        string name
        text description
        json settings
        boolean isBuiltIn
        datetime createdAt
    }
```

### 4.2 数据库表定义

#### users 表
```sql
CREATE TABLE users (
    id TEXT PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT DEFAULT 'user',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

#### jobs 表
```sql
CREATE TABLE jobs (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    source_file TEXT NOT NULL,
    output_file TEXT NOT NULL,
    preset_id TEXT,
    status TEXT DEFAULT 'queued',
    progress REAL DEFAULT 0,
    error_log TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    started_at DATETIME,
    completed_at DATETIME,
    FOREIGN KEY (user_id) REFERENCES users(id)
);
```

#### presets 表
```sql
CREATE TABLE presets (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    settings TEXT NOT NULL,
    is_built_in INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

## 5. HandBrake CLI 集成

### 5.1 转码命令构建
```javascript
function buildHandBrakeCommand(job, preset) {
  const args = [
    '-i', job.sourceFile,
    '-o', job.outputFile,
    '--preset', preset.name,
    '--json'
  ];
  
  return `HandBrakeCLI ${args.join(' ')}`;
}
```

### 5.2 进度解析
HandBrake CLI 通过 JSON 输出或正则表达式解析进度:
```
Encoding: task 1 of 1, 45.234567 %
```

### 5.3 错误处理
- 捕获 stderr 输出
- 解析错误代码
- 记录完整日志

## 6. Docker 配置

### 6.1 Dockerfile
```dockerfile
FROM alpine:3.19

# 安装 Node.js 和 HandBrake
RUN apk add --no-cache \
    nodejs \
    npm \
    handbrake-cli \
    ffmpeg \
    && npm install -g npm

# 复制应用代码
COPY backend /app/backend
COPY frontend /app/frontend

# 安装依赖
WORKDIR /app/backend
RUN npm install --production

WORKDIR /app/frontend
RUN npm install && npm run build

# 暴露端口
EXPOSE 3000

# 启动命令
CMD ["node", "/app/backend/server.js"]
```

### 6.2 docker-compose.yml
```yaml
version: '3.8'

services:
  handbrake-webui:
    build:
      context: .
      dockerfile: docker/Dockerfile
    ports:
      - "3000:3000"
    volumes:
      - ./config:/config
      - ./source:/source
      - ./output:/output
    environment:
      - ADMIN_USERNAME=admin
      - ADMIN_PASSWORD=changeme
      - JWT_SECRET=your-secret-key
      - MAX_CONCURRENT_JOBS=2
    restart: unless-stopped
```

## 7. 安全策略

### 7.1 JWT 配置
- Access Token 有效期: 1 小时
- Refresh Token 有效期: 7 天
- Token 签名算法: HS256

### 7.2 密码策略
- 最小长度: 8 字符
- 密码加密: bcrypt (cost factor 12)

### 7.3 API 安全
- 所有接口需要认证 (除了 /auth/*)
- 文件上传大小限制: 10GB
- 请求速率限制: 100 请求/分钟

## 8. 性能优化

### 8.1 前端优化
- React.lazy 路由懒加载
- 图片和视频懒加载
- 虚拟列表处理大文件列表
- 状态管理优化 (Zustand)

### 8.2 后端优化
- SQLite 连接池
- 数据库查询优化 (索引)
- 流式文件处理
- 任务队列管理

### 8.3 HandBrake 优化
- 硬件加速 (如果可用)
- 合理的并发任务数
- 任务优先级管理
