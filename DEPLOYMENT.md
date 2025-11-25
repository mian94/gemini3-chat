# DoodleChat GenZ 部署指南

## 使用Docker部署

### 准备工作
1. 确保您的服务器上已经安装了Docker
2. 确保您的服务器上已经开放了80端口

### 部署步骤

1. **将项目文件复制到服务器**
   ```bash
   # 使用scp命令将项目文件复制到服务器（示例）
   scp -r . root@8.137.53.3:/var/www/gemini3-chat
   ```

2. **连接到服务器**
   ```bash
   ssh root@8.137.53.3
   ```

3. **进入项目目录**
   ```bash
   cd /var/www/gemini3-chat
   ```

4. **构建Docker镜像**
   ```bash
   docker build -t doodlechat-genz .
   ```

5. **运行Docker容器**
   ```bash
   # 运行容器，将容器的80端口映射到主机的80端口
   docker run -d --name doodlechat-genz -p 80:80 doodlechat-genz
   ```

6. **验证部署**
   ```bash
   # 检查容器状态
   docker ps
   
   # 测试应用访问
   curl http://localhost
   ```

### 环境变量配置

如果您需要设置Gemini API密钥，可以在构建或运行时设置：

**构建时设置：**
```bash
docker build --build-arg GEMINI_API_KEY=your_api_key -t doodlechat-genz .
```

**运行时设置：**
```bash
docker run -d --name doodlechat-genz -p 80:80 -e GEMINI_API_KEY=your_api_key doodlechat-genz
```

## 不使用Docker的部署方法

如果您不想使用Docker，也可以直接使用Nginx部署：

1. **构建应用**
   ```bash
   # 在本地构建应用
   npm run build
   
   # 将构建后的文件复制到服务器
   scp -r dist/* root@8.137.53.3:/var/www/gemini3-chat/dist
   ```

2. **配置Nginx**
   ```bash
   # 在服务器上创建Nginx配置文件
   cat > /etc/nginx/conf.d/doodlechat-genz.conf << 'EOF'
   server {
       listen 80 default_server;
       server_name _;
       
       root /var/www/gemini3-chat/dist;
       index index.html;
       
       location / {
           try_files $uri $uri/ /index.html;
       }
   }
   EOF
   ```

3. **重启Nginx**
   ```bash
   systemctl restart nginx
   ```

## 管理命令

### Docker容器管理
```bash
# 停止容器
docker stop doodlechat-genz

# 启动容器
docker start doodlechat-genz

# 删除容器
docker rm doodlechat-genz

# 查看容器日志
docker logs doodlechat-genz
```

### 更新应用
```bash
# 进入项目目录
cd /var/www/gemini3-chat

# 拉取最新代码（如果使用git）
git pull

# 重新构建镜像
docker build -t doodlechat-genz .

# 停止并删除旧容器
docker stop doodlechat-genz
docker rm doodlechat-genz

# 运行新容器
docker run -d --name doodlechat-genz -p 80:80 doodlechat-genz
```

## 故障排查

1. **检查Nginx配置**
   ```bash
   nginx -t
   ```

2. **查看Nginx日志**
   ```bash
   tail -f /var/log/nginx/error.log
   ```

3. **查看Docker容器日志**
   ```bash
   docker logs doodlechat-genz
   ```

4. **检查容器状态**
   ```bash
   docker inspect doodlechat-genz
   ```

## 安全建议

1. 不要在Dockerfile中硬编码API密钥，使用环境变量
2. 定期更新依赖包，特别是有安全漏洞的包
3. 考虑使用HTTPS，配置SSL证书
4. 限制Nginx的请求大小和访问频率，防止DoS攻击