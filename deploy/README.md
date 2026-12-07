# Deploy Learning Lab API lên VPS (Nginx + certbot + systemd)

Dành cho: người cài lần đầu trên VPS Ubuntu 22.04/24.04 có quyền root. Thay `api.example.com` bằng domain thật ở mọi bước.

API chạy ở `127.0.0.1:8710` (tránh các cổng 3000/8000/8001 mà dự án khác trên VPS hay dùng), Nginx nhận HTTPS ở cổng 443 rồi chuyển vào. Web app (`web/dist`) do chính API phục vụ, nên chỉ cần một site Nginx.

## 0. Chuẩn bị
- Bản ghi DNS **A** của `api.example.com` trỏ về IP VPS (kiểm: `ping -c 3 api.example.com`).
- Trên VPS có: `git`, `python3` (≥ 3.10) + `python3-venv`, Node.js + npm, `nginx`, `certbot` + `python3-certbot-nginx`.
  ```bash
  sudo apt update && sudo apt install -y git python3-venv nginx certbot python3-certbot-nginx
  node -v    # cần ≥ 18 (Vite 6), nên dùng 20 LTS trở lên
  ```
  Chưa có Node, hoặc `node -v` < 18 (apt của Ubuntu 22.04 chỉ có Node 12): cài Node 20 LTS từ NodeSource theo hướng dẫn ở https://github.com/nodesource/distributions rồi chạy lại `node -v`.

## 1. User riêng, mã nguồn, thư mục dữ liệu
Home của user (`/home/learninglab`: khoá SSH, cache npm/pip) tách khỏi thư mục mã nguồn. Nhờ vậy `/opt/learning-lab` còn trống khi `git clone`.
```bash
sudo useradd --system --create-home --home-dir /home/learninglab --shell /usr/sbin/nologin learninglab
sudo install -d -o learninglab -g learninglab -m 755 /opt/learning-lab
sudo install -d -o learninglab -g learninglab -m 750 /var/lib/learning-lab /var/backups/learning-lab
sudo -u learninglab -H git clone https://github.com/maiduong05082004/learning-lab.git /opt/learning-lab
```
Repo private: bỏ dòng `git clone https://...` ở trên, thay bằng deploy key (chỉ đọc):
```bash
sudo -u learninglab -H install -d -m 700 /home/learninglab/.ssh     # ssh-keygen không tự tạo thư mục
sudo -u learninglab -H ssh-keygen -t ed25519 -N "" -C learning-lab-vps -f /home/learninglab/.ssh/github_deploy
sudo -u learninglab -H tee /home/learninglab/.ssh/config >/dev/null <<'EOF'
Host github.com
  IdentityFile ~/.ssh/github_deploy
  IdentitiesOnly yes
EOF
sudo -u learninglab -H chmod 600 /home/learninglab/.ssh/config   # ssh từ chối config ghi được bởi group/others
sudo cat /home/learninglab/.ssh/github_deploy.pub   # dán vào GitHub > repo > Settings > Deploy keys (không tick "Allow write access")
sudo -u learninglab -H ssh -T git@github.com         # lần đầu: so fingerprint với docs.github.com ("GitHub's SSH key fingerprints") rồi gõ yes
sudo -u learninglab -H git clone git@github.com:maiduong05082004/learning-lab.git /opt/learning-lab
```

## 2. Backend + web
```bash
sudo -u learninglab -H python3 -m venv /opt/learning-lab/backend/.venv
sudo -u learninglab -H /opt/learning-lab/backend/.venv/bin/pip install -r /opt/learning-lab/backend/requirements.txt
sudo -u learninglab -H bash -c 'cd /opt/learning-lab/web && npm ci && npm run build'
```

## 3. Biến môi trường (secret)
```bash
sudo install -d -m 750 -g learninglab /etc/learning-lab
sudo cp /opt/learning-lab/deploy/api.env.example /etc/learning-lab/api.env
sudo chgrp learninglab /etc/learning-lab/api.env && sudo chmod 640 /etc/learning-lab/api.env
openssl rand -hex 32          # dán vào LEARNING_LAB_JWT_SECRET
sudo nano /etc/learning-lab/api.env   # sửa LEARNING_LAB_CORS_ORIGINS=https://api.example.com
```
Thiếu secret hoặc để `CORS=*` thì API **từ chối khởi động** (cố ý).

## 4. systemd
```bash
sudo cp /opt/learning-lab/deploy/learning-lab-api.service /opt/learning-lab/deploy/learning-lab-{backup,guest-cleanup}.{service,timer} /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now learning-lab-api learning-lab-backup.timer learning-lab-guest-cleanup.timer
curl -s http://127.0.0.1:8710/api/health      # {"status":"ok",...}
journalctl -u learning-lab-api -f              # xem log (thay cho tmux attach)
```

## 5. Nginx + HTTPS
```bash
sudo cp /opt/learning-lab/deploy/nginx-learning-lab.conf /etc/nginx/sites-available/learning-lab
sudo sed -i 's/api.example.com/<domain thật>/' /etc/nginx/sites-available/learning-lab
sudo ln -s /etc/nginx/sites-available/learning-lab /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d <domain thật>        # tự thêm khối 443 + chuyển hướng HTTP→HTTPS, tự gia hạn
curl -s https://<domain thật>/api/health
curl -sI https://<domain thật>/ | grep -i -E 'x-content-type|x-frame|referrer'   # 3 header bảo mật
```
Sau khi HTTPS đã chạy ổn định vài ngày, có thể bật HSTS: `sudo certbot --nginx -d <domain thật> --hsts --reinstall`. Đã bật thì trình duyệt sẽ từ chối HTTP cho domain này trong nhiều tháng, rất khó quay lại, nên chỉ bật khi chắc chắn giữ HTTPS.

## 6. Nối với app mobile
Trong `mobile/eas.json`, profile `preview` và `production` thêm:
```json
"env": {
  "EXPO_PUBLIC_API_URL": "https://<domain thật>",
  "EXPO_PUBLIC_PRIVACY_URL": "https://<domain thật>/privacy.html"
}
```
URL privacy này cũng là URL điền vào Google Play Console và App Store Connect.

## Cập nhật phiên bản mới
```bash
sudo /opt/learning-lab/deploy/deploy.sh      # backup DB → git pull → pip → build web → restart → kiểm health
```
Lỗi health thì script in 40 dòng log cuối và thoát mã 1; bản cũ của DB nằm ở `/var/backups/learning-lab/`.

## Dọn tài khoản khách
App mobile tạo tài khoản khách ngay lần mở đầu, nên `learning-lab-guest-cleanup.timer` chạy lúc 04:00 giờ Việt Nam (sau backup) để xoá:
- khách **chưa học lần nào** sau 7 ngày,
- khách **không hoạt động 90 ngày**: không ôn, không phân tích, không sửa câu hỏi, không mở huy hiệu.

Tài khoản đã đăng ký không bao giờ bị xoá. Xem trước, không xoá gì:
```bash
cd /opt/learning-lab/backend && sudo -u learninglab env LEARNING_LAB_DB_PATH=/var/lib/learning-lab/learning_lab.db .venv/bin/python -m app.guests --dry-run
journalctl -u learning-lab-guest-cleanup -n 5     # kết quả các lần chạy
```

## Backup và khôi phục
- Tự chạy 03:30 giờ Việt Nam mỗi ngày (`systemctl list-timers learning-lab-backup.timer`), giữ 14 ngày, có kiểm `integrity_check`. File backup mode 600 (chỉ `learninglab` đọc), nên khi khôi phục phải dùng `sudo`.
- Khôi phục:
  ```bash
  sudo systemctl stop learning-lab-api
  sudo gunzip -c /var/backups/learning-lab/learning_lab-YYYYMMDD-HHMMSS.db.gz | sudo -u learninglab tee /var/lib/learning-lab/learning_lab.db >/dev/null
  sudo systemctl start learning-lab-api
  ```
