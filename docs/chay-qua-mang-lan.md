# Chạy CalculusLab qua mạng LAN — nhiều máy dùng chung dữ liệu

Tài liệu này hướng dẫn cách đưa CalculusLab lên một máy chủ nhỏ trong mạng nội bộ để **máy Giáo viên đăng bài, máy Sinh viên nhận được ngay qua mạng** (không cần tải lại trang, không phụ thuộc LocalStorage của từng máy).

## 1. Cách hoạt động

- `server.py` (Python thuần, chỉ dùng thư viện chuẩn, không cần Node/npm/Internet) làm ba việc:
  1. Phục vụ toàn bộ website tĩnh (HTML/CSS/JS) trong thư mục `calculuslab/`.
  2. Cung cấp REST API tại `/api` để mọi máy đọc/ghi **cùng một tệp `db.json`** trên máy chủ.
  3. Lưu tệp đính kèm (ảnh, PDF, TXT…) tại `/api/files` để máy khác tải và xem trước được.
- Mọi máy trong cùng mạng LAN mở **cùng một địa chỉ** `http://<IP-máy-chủ>:8787/`. Khi trang tải xong, `js/modules/data-source.js` tự nhận diện máy chủ CalculusLab (`/api/health` hoặc header `X-CL-Server`) và chuyển sang chế độ `server`.
- Sau mỗi thao tác ghi (đăng bài giảng, tạo bài tập, ra đề, nộp bài, chấm điểm, duyệt tài khoản, lưu cấu hình, tải tệp…), trình duyệt gửi thay đổi lên máy chủ. Các máy khác **hỏi máy chủ mỗi 2 giây** (`GET /api/meta`); chỉ khi `rev` tăng mới tải `GET /api/db` và vẽ lại. Thời gian nhận thực đo trong kiểm thử: **~1,1–2,0 giây**.
- Trang lớp học của Sinh viên tự cập nhật tại chỗ nếu em không gõ dở ô nhập nào; nếu đang gõ thì hiện dải nhắc **“Có nội dung mới”** kèm nút **“Cập nhật nội dung”**. Trong **phòng thi** (khi đồng hồ đếm ngược đang chạy) trang tuyệt đối không tự vẽ lại và không hiện dải nhắc để không làm mất bài đang làm.
- Đây là đồng bộ **gần thời gian thực bằng polling 2 giây**, không phải WebSocket.

## 2. Yêu cầu

- Máy chủ: Windows/macOS/Linux có **Python 3.8 trở lên** (kiểm tra bằng `python --version` hoặc `py -3 --version`). Không cần cài thêm gói nào.
- Máy người dùng: Chrome hoặc Edge (khuyến nghị bản mới), kết nối cùng mạng LAN/Wi-Fi với máy chủ.
- Tệp `calculuslab/db.json` là dữ liệu dùng chung ban đầu; không cần mở cổng ra Internet.

## 3. Chạy máy chủ

### Cách nhanh trên Windows

1. Mở thư mục `calculuslab`.
2. Nhấp đúp `start-server.bat`. Cửa sổ dòng lệnh hiện các địa chỉ máy chủ, ví dụ:

   ```text
   May nay                 : http://localhost:8787/
   May khac trong mang LAN : http://192.168.1.20:8787/
   ```

   (phần chữ trong cửa sổ máy chủ in không dấu để tránh lỗi hiển thị trên CMD; nếu dòng “May khac trong mang LAN” báo không tìm thấy địa chỉ LAN thì kiểm tra Wi-Fi/Ethernet).
3. Trên máy Giáo viên và máy Sinh viên, mở đúng địa chỉ LAN đó trong Chrome/Edge.
4. Để tắt máy chủ: đóng cửa sổ hoặc nhấn `Ctrl+C`.

### Cách chạy bằng dòng lệnh

```bash
cd calculuslab
python server.py
# hoặc chọn cổng khác
python server.py --port 9000
# mở luôn trình duyệt trên máy chủ
python server.py --open
```

| Tham số | Mặc định | Ý nghĩa |
| --- | --- | --- |
| `--host` | `0.0.0.0` | Địa chỉ lắng nghe. `0.0.0.0` cho phép máy khác trong LAN truy cập; `127.0.0.1` chỉ máy chủ dùng được. |
| `--port` | `8787` | Cổng máy chủ. |
| `--db` | `db.json` cạnh `server.py` | Tệp dữ liệu dùng chung. |
| `--uploads` | `uploads/` cạnh tệp dữ liệu | Thư mục lưu tệp đính kèm. |
| `--no-backup` | tắt | Không tự tạo `db.backup.json` khi khởi động. |
| `--open` | tắt | Tự mở trang chủ trong trình duyệt máy chủ. |

### Firewall Windows

- Lần đầu chạy, Windows có thể hỏi **“Allow access”**: tích **Private networks** rồi bấm **Allow access**.
- Nếu bị chặn, mở PowerShell/CMD bằng quyền Quản trị viên và chạy:

  ```bat
  netsh advfirewall firewall add rule name="CalculusLab 8787" dir=in action=allow protocol=TCP localport=8787
  ```

- Xem IP máy chủ: chạy `ipconfig`, lấy **IPv4 Address** của card mạng đang dùng (ví dụ `192.168.1.20`).
- Máy khác không vào được thường do: khác mạng Wi-Fi, mạng khách (Guest) chặn thiết bị tới thiết bị, firewall đang chặn, hoặc dùng nhầm `127.0.0.1` trên máy khác.

## 4. Kiểm tra nhanh trên hai máy

1. Trên máy chủ, mở `http://<IP>:8787/api/health` — thấy JSON có `"name": "calculuslab-server"` và `"rev"` là máy chủ đang chạy.
2. **Máy Giáo viên:** mở `http://<IP>:8787/login.html`, chọn tab **Giáo viên**, đăng nhập `demo.gv` / `123456`, vào **Soạn bài giảng** (`lesson-editor.html`).
3. **Máy Sinh viên:** mở cùng địa chỉ, chọn tab **Học sinh**, đăng nhập `demo.sv` / `123456`, vào **Bài giảng trên lớp** (`class-lectures.html`).
4. Máy Giáo viên tạo bài (hoặc sửa tiêu đề) rồi bấm **Đăng**. Máy Sinh viên sau khoảng 1–2 giây sẽ thấy bài mới (tự mở nếu em chưa chọn bài nào) mà **không cần F5**.
5. Muốn chắc chắn đang ở chế độ dùng chung: mở DevTools → Console → gõ `CLModules.dataSource.status()`, thấy `mode: "server"`, `server: true`, `connected: true`, `online: true`, `base: "api"`.

Tương tự với bài tập (`assignment-manager.html` → `practice.html`/`class-lectures.html`) và đề kiểm tra (`exam-manager.html` → `exam-taking.html`).

## 5. Các chế độ dữ liệu và cách ưu tiên

| Cách mở | Chế độ | Dữ liệu lưu ở đâu |
| --- | --- | --- |
| Qua `server.py` (`http://<IP>:8787/...`) | `server` | Ghi lên máy chủ dùng chung; máy khác nhận trong ~2 giây |
| `...?api=http://<IP-khác>:8787/api` | `server` | Trỏ tới máy chủ ở địa chỉ khác (CORS đã mở); dùng khi trang tĩnh đặt ở web server khác |
| Web server tĩnh (ví dụ `python -m http.server 8080`) | `db.json` | Mỗi máy tự đọc `db.json` rồi lưu LocalStorage riêng — **không chia sẻ** |
| Mở trực tiếp `index.html` (`file://`) hoặc `?source=local` | `local` | `js/mock-data.js` + LocalStorage của máy đó |

- `?api=...` được ưu tiên hơn tự dò; có thể lưu địa chỉ vào khóa `calculuslab:api-base` trong LocalStorage.
- `?source=local` luôn buộc chạy cục bộ, hữu ích khi muốn trình diễn không cần máy chủ.
- Khi chạy bằng web server tĩnh thuần, ứng dụng không gọi `/api` nên console không có lỗi 404.

## 6. Dữ liệu, tệp đính kèm và sao lưu

- **Nguồn chuẩn là `db.json` trên máy chủ.** Trong chế độ `server`, mọi collection (kể cả `lessons`, `questionBank`, `notifications`, `systemConfig`…) đều lấy theo máy chủ; dữ liệu chỉ có trên máy cục bộ (tài khoản tạo lúc chưa nối máy chủ) được giữ lại theo cơ chế đồng bộ tài khoản.
- Ghi tệp an toàn: máy chủ ghi ra tệp tạm rồi đổi tên (`os.replace`), khóa trong tiến trình (`RLock`), có thể chạy nhiều máy truy cập đồng thời. `rev` tăng sau mỗi lần ghi thực sự làm thay đổi dữ liệu.
- `db.backup.json`: lần khởi động đầu tiên (nếu chưa có), máy chủ tự sao lưu bản gốc cạnh `db.json`. Muốn khôi phục: dừng máy chủ, chép `db.backup.json` thành `db.json`, chạy lại.
- Tệp đính kèm được lưu trong `uploads/` (mặc định cạnh `db.json`): mỗi tệp gồm `<id>.bin` và `<id>.json` (tên, MIME, kích thước). Tệp tối đa 40 MB/lần; máy Sinh viên tải tệp trực tiếp từ máy chủ qua `GET /api/files/<id>`.
- Không sửa tay `db.json` khi máy chủ đang chạy. Sao lưu định kỳ cả `db.json` và thư mục `uploads/`.
- Muốn trả về dữ liệu mẫu ban đầu: dừng máy chủ, chép lại `db.json` gốc của bộ bài (hoặc `db.backup.json`) rồi chạy lại.

## 7. Khi mất kết nối máy chủ

- Trang đang mở không sập; `CLModules.dataSource.status()` chuyển `online: false` (vẫn `connected: true`), dòng trạng thái báo **“Mất kết nối tới máy chủ…”**.
- Thao tác ghi lúc này **báo lỗi** (ví dụ “Không kết nối được máy chủ để lưu dữ liệu…”) và **không âm thầm lưu cục bộ** để tránh dữ liệu hai nơi lệch nhau.
- Khi máy chủ chạy lại, vòng polling tự kết nối lại (`online: true`) và tiếp tục nhận thay đổi mới mà không cần tải lại trang.
- Nếu máy chủ không bao giờ trở lại, có thể chuyển sang `?source=local` để làm việc cục bộ (dữ liệu khi đó chỉ nằm trên máy đang dùng).

## 8. Giới hạn bảo mật — chỉ dùng trong lớp học nội bộ

Đây là máy chủ phục vụ đồ án/demo, **không phải hệ thống có bảo mật**:

- **Không xác thực phía máy chủ.** Bất kỳ ai truy cập được cổng `8787` đều gọi được `/api` để đọc/ghi/xóa bất kỳ collection nào. Việc phân quyền Giáo viên/Sinh viên/Quản trị viên hiện được kiểm tra ở phía trình duyệt như trước đây.
- `GET /api/db` trả **toàn bộ** dữ liệu, kể cả bản nháp bài giảng/bài tập/đề. Việc “bản nháp không lộ ra giao diện Sinh viên” chỉ đúng ở giao diện, không phải ở dữ liệu trả về.
- Mật khẩu tài khoản mẫu nằm dạng rõ trong `db.json` như bộ dữ liệu gốc; không dùng mật khẩu thật.
- Không có HTTPS (dữ liệu truyền dạng rõ trong mạng LAN); CORS mở `*`; không giới hạn tần suất.
- Chỉ chạy trong mạng tin cậy (phòng học, gia đình). **Không** chuyển tiếp cổng ra Internet, không dùng ở quán cà phê/Wi-Fi công cộng.
- Tệp tải lên được kiểm tra id an toàn (`[A-Za-z0-9][A-Za-z0-9._-]{0,80}`) và không cho ghi đè tệp ngoài thư mục `uploads/`, nhưng không quét virus/nội dung.

## 9. Xử lý sự cố thường gặp

| Hiện tượng | Cách xử lý |
| --- | --- |
| `Address already in use` / cổng bận | Chạy `python server.py --port 9000` (và mở đúng cổng mới trên máy khác). |
| Máy khác không mở được trang | Kiểm tra cùng mạng LAN, dùng IP (không dùng `127.0.0.1`), mở firewall như mục 3. |
| Trang mở được nhưng không đồng bộ | Gõ `CLModules.dataSource.status()` — nếu `mode` là `db.json`/`local` thì đang không mở qua `server.py`; nếu `online: false` thì máy chủ đã tắt hoặc bị chặn. |
| Tệp đính kèm không xem được ở máy khác | Kiểm tra thư mục `uploads/` cạnh `db.json` còn nguyên và máy Sinh viên gọi được `/api/files/<id>`. |
| Dữ liệu sai sau khi sửa tay | Dừng máy chủ, khôi phục từ `db.backup.json`, chạy lại. |
| Muốn dọn dữ liệu thử nghiệm | Dừng máy chủ, xóa `db.json` (chép lại bản gốc), xóa `uploads/` và `db.backup.json` nếu không cần. |

## 10. Ghi chú kỹ thuật ngắn (cho người bảo trì)

- `server.py` dùng `ThreadingHTTPServer`, mỗi phản hồi có header `X-CL-Rev` (phiên bản dữ liệu), `X-CL-Server: calculuslab-server`; API trả JSON kèm CORS.
- Các endpoint chính: `GET /api` (danh sách endpoint), `GET /api/health`, `GET /api/meta` (`rev`, `updatedAt`), `GET /api/db`, `GET/POST/PUT/PATCH/DELETE /api/<collection>[/<id>]`, `POST/GET/DELETE /api/files[/<id>]`.
- `POST`/`PUT` là upsert theo `id` (không nhân bản bản ghi trùng id); `PATCH` gộp trường; collection dạng object (`systemConfig`) chỉ gộp, không xóa khóa khác; `DELETE` trả `{ ok, id, removed }`.
- Tệp tĩnh trả `Cache-Control: no-cache, must-revalidate` để máy khác nhận bản JS/CSS mới ngay khi cập nhật máy chủ.
- Mã liên quan: `server.py`, `start-server.bat`, `js/modules/data-source.js`, `js/api.js`, `js/modules/file-vault.js`, `js/modules/classroom-ui.js`, `js/modules/student-classroom.js`, `js/modules/teacher-classroom.js`.
