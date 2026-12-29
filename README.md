# CinePulse

Theo dõi phim AI trên YouTube và phim ngắn Hongguo. Web tĩnh (React + Vite), dữ liệu do `scripts/sync.ts` tạo ra.

## Chạy trên máy (Node 22.12 trở lên)
    npm install
    copy .env.example .env      (macOS/Linux: cp .env.example .env) rồi điền GEMINI_API_KEY
    npm run sync                tạo public/data/feed.json
    npm run dev                 mở http://localhost:5173

## Đưa lên GitHub Pages
1. Tạo repo, đẩy toàn bộ code lên nhánh `main` (gồm cả thư mục `.github`).
2. Settings > Pages > Source: chọn **GitHub Actions**.
3. Settings > Secrets and variables > Actions: thêm `GEMINI_API_KEY` (và `YOUTUBE_API_KEY` nếu có).
4. Tab Actions > Deploy GitHub Pages > Run workflow.

## Muốn sửa gì thì mở file nào
| Việc | File |
|---|---|
| Giao diện | `src/components/`, `src/index.css` |
| Câu lệnh tìm phim YouTube / Hongguo | `scripts/youtube.ts` / `scripts/hongguo.ts` |
| Cách lọc, xếp hạng | `scripts/snapshot.ts` |
| Model AI | `scripts/gemini.ts` hoặc biến `GEMINI_MODEL` |
| Lịch tự cập nhật | `.github/workflows/deploy.yml` |

## Nút "Cập nhật ngay" (Cloudflare Worker, làm 1 lần)
1. GitHub > Settings (tài khoản) > Developer settings > Fine-grained tokens: tạo token chỉ cho repo này, quyền **Actions: Read and write**.
2. dash.cloudflare.com > Workers & Pages > tạo Worker, dán nội dung `worker/sync-worker.js`, Deploy.
3. Trong Worker > Settings > Variables and Secrets:
   - `GITHUB_TOKEN` (loại Secret): token ở bước 1
   - `REPO`: `tên-bạn/tên-repo`
   - `ALLOWED_ORIGIN`: `https://tên-bạn.github.io` (không có dấu / ở cuối)
4. Trong repo > Settings > Secrets and variables > Actions > tab **Variables**: thêm `SYNC_URL` = địa chỉ Worker.
5. Chạy lại workflow một lần.

Hai lượt cập nhật cách nhau tối thiểu 10 phút (sửa `COOLDOWN_MINUTES` trong Worker).
