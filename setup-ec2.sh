#!/bin/bash
set -e

echo "=== 1. Updating system & installing Node.js + Nginx ==="
sudo apt update
sudo apt install -y curl nginx
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

echo "=== 2. Installing API dependencies & PM2 ==="
npm install
sudo npm install -g pm2

echo "=== 3. Starting API with PM2 ==="
pm2 delete ec2-rest-api 2>/dev/null || true
pm2 start server.js --name ec2-rest-api
pm2 save
sudo env PATH=$PATH:/usr/bin pm2 startup systemd -u ubuntu --hp /home/ubuntu || true

echo "=== 4. Configuring Nginx on port 80 ==="
sudo tee /etc/nginx/sites-available/ec2-rest-api > /dev/null <<'EOF'
server {
    listen 80;
    server_name _;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
EOF

sudo ln -sf /etc/nginx/sites-available/ec2-rest-api /etc/nginx/sites-enabled/ec2-rest-api
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl restart nginx

echo "=== Done! Your API is live on port 80 ==="
curl -s http://localhost/health
echo ""
