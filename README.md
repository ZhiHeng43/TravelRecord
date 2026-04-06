# 旅行照片回忆工具

这是一个使用 Node.js + Express + Google Vision API 构建的单页面旅行照片回忆工具。

## 功能特性

- 单用户，无需登录
- 支持多张照片上传（JPG/PNG格式）
- 自动读取EXIF拍摄时间和GPS坐标
- 调用Google Vision API分析照片
- 返回三段文字：人物关系与情绪、景物描述、地点历史文化
- 数据存储在本地的photos.json文件和uploads/文件夹
- 单页面应用，包含三个视图：上传、时间轴、详情

## 技术栈

- 后端：Node.js + Express
- 文件上传：multer
- 图像分析：Google Vision API
- 前端：纯 HTML/CSS/JavaScript

## 安装和运行

1. **安装依赖**
   ```bash
   cd travel-photo-memo
   npm install
   ```

2. **配置API密钥**
   在 `.env` 文件中设置 Google Vision API 密钥：
   ```
   VISION_API_KEY=AIzaSyDIGMcslaCy7z-jaaHlnVBjUp8TNYM6J50
   PORT=3000
   ```

3. **启动服务器**
   ```bash
   npm start
   ```

4. **访问应用**
   打开浏览器访问 `http://localhost:3000`

## 使用说明

### 上传视图
- 拖拽照片到指定区域或点击上传按钮
- 支持多张照片同时上传
- 显示上传进度和状态

### 时间轴视图
- 所有照片按拍摄日期倒序排列
- 网格卡片显示缩略图、日期、地点摘要
- 顶部有地点筛选下拉框

### 详情视图
- 点击照片卡片进入详情
- 显示大图和AI分析结果
- 可编辑AI分析结果的三段文字
- 可添加用户备注并保存

## 项目结构

```
travel-photo-memo/
├── server.js              # Express 服务器
├── package.json           # 项目依赖
├── photos.json            # 照片数据存储
├── .env                   # 环境变量配置
├── uploads/               # 上传的照片
├── public/
│   ├── index.html         # 单页面应用
│   ├── style.css          # 样式文件
│   └── app.js             # 前端逻辑
```

## API 接口

- `POST /upload` - 上传照片
- `GET /photos` - 获取所有照片
- `GET /photo/:id` - 获取单张照片详情
- `PUT /photo/:id` - 更新照片信息

## 注意事项

- 需要有效的 Google Vision API 密钥
- 确保 `uploads/` 文件夹有写入权限
- 照片文件会存储在 `uploads/` 文件夹中
- 所有数据保存在 `photos.json` 文件中

## 技术实现

### 后端
- Express 服务器处理文件上传和API请求
- multer 处理文件上传
- Google Vision API 进行图像分析
- 数据持久化到 JSON 文件

### 前端
- 纯 HTML/CSS/JavaScript 实现
- 三个视图切换
- 拖拽上传功能
- 响应式设计
- 平滑动画效果

## 许可证

MIT License