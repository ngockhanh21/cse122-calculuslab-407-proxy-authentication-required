#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""CalculusLab - máy chủ dùng chung cho lớp học.

Một tệp Python thuần (chỉ dùng thư viện chuẩn, không cần Node/npm) làm 3 việc:
  1. Phục vụ toàn bộ website tĩnh (HTML/CSS/JS) trong thư mục chứa server.py.
  2. Cung cấp REST API tại /api để mọi máy trong mạng LAN đọc/ghi CÙNG một db.json.
  3. Lưu tệp đính kèm (ảnh, PDF...) tại /api/files để máy khác tải lại được.

Chạy:
    python server.py                 # 0.0.0.0:8787, dữ liệu db.json cạnh server.py
    python server.py --port 9000
    python server.py --db db.json --uploads uploads
    python server.py --host 127.0.0.1   # chỉ máy này truy cập được

Sau khi chạy, mở http://<IP-máy-chủ>:8787/ trên mọi máy trong cùng mạng LAN.
Mọi thao tác đăng bài của Giáo viên được ghi vào db.json trên máy chủ; máy
Sinh viên tự động nhận thay đổi (polling /api/meta + /api/db).
"""

import argparse
import json
import mimetypes
import os
import re
import secrets
import shutil
import socket
import sys
import threading
import time
import traceback
import urllib.parse
import webbrowser
from datetime import datetime, timezone
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

APP_DIR = os.path.dirname(os.path.abspath(__file__))
SERVER_NAME = "calculuslab-server"
SERVER_VERSION = "1.0.0"
MAX_BODY = 40 * 1024 * 1024  # 40 MB cho mỗi lần tải tệp / ghi dữ liệu
FILE_ID_RE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._-]{0,80}$")

# Một số bản Windows đăng ký MIME cho .js/.css không chuẩn -> ghi đè tường minh.
mimetypes.add_type("application/javascript", ".js")
mimetypes.add_type("application/javascript", ".mjs")
mimetypes.add_type("text/css", ".css")
mimetypes.add_type("application/json", ".json")
mimetypes.add_type("image/svg+xml", ".svg")
mimetypes.add_type("font/woff2", ".woff2")
mimetypes.add_type("font/woff", ".woff")


def iso_now():
    return datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")


class ApiError(Exception):
    def __init__(self, status, message):
        super().__init__(message)
        self.status = status
        self.message = message


class DataStore:
    """Kho dữ liệu dùng chung: nạp db.json, ghi nguyên tử, tăng rev sau mỗi thay đổi."""

    def __init__(self, db_path, upload_dir):
        self.db_path = os.path.abspath(db_path)
        self.upload_dir = os.path.abspath(upload_dir)
        self.lock = threading.RLock()
        self.rev = 0
        self.updated_at = iso_now()
        self.data = {}
        self._load()

    # ---------- nạp / lưu ----------
    def _load(self):
        if not os.path.exists(self.db_path):
            raise RuntimeError("Không tìm thấy tệp dữ liệu: " + self.db_path)
        with open(self.db_path, "r", encoding="utf-8") as handle:
            data = json.load(handle)
        if not isinstance(data, dict) or not isinstance(data.get("accounts"), list):
            raise RuntimeError("Tệp dữ liệu phải là đối tượng JSON chứa collection accounts.")
        self.data = data
        self._bump()

    def _bump(self):
        # rev tăng đơn điệu, kể cả sau khi khởi động lại máy chủ (dựa trên đồng hồ ms).
        self.rev = max(int(time.time() * 1000), self.rev + 1)
        self.updated_at = iso_now()

    def _persist(self):
        directory = os.path.dirname(self.db_path) or "."
        temp_path = os.path.join(directory, ".db-%d-%d.tmp" % (os.getpid(), threading.get_ident()))
        text = json.dumps(self.data, ensure_ascii=False, indent=2) + "\n"
        with open(temp_path, "w", encoding="utf-8", newline="\n") as handle:
            handle.write(text)
            handle.flush()
            os.fsync(handle.fileno())
        os.replace(temp_path, self.db_path)

    def _commit(self, name, new_value, old_value):
        self.data[name] = new_value
        try:
            self._persist()
        except Exception:
            self.data[name] = old_value
            raise
        self._bump()

    # ---------- đọc ----------
    def meta(self):
        with self.lock:
            return {
                "name": SERVER_NAME,
                "version": SERVER_VERSION,
                "rev": self.rev,
                "updatedAt": self.updated_at,
                "collections": sorted(self.data.keys()),
                "counts": {key: (len(value) if isinstance(value, list) else None) for key, value in self.data.items()},
            }

    def has_collection(self, name):
        with self.lock:
            return name in self.data

    def snapshot(self):
        with self.lock:
            return json.loads(json.dumps(self.data, ensure_ascii=False)), self.rev, self.updated_at

    def collection(self, name):
        with self.lock:
            if name not in self.data:
                raise ApiError(404, "Không có bộ dữ liệu: " + name)
            return json.loads(json.dumps(self.data[name], ensure_ascii=False)), self.rev

    def item(self, name, item_id):
        with self.lock:
            current = self.data.get(name)
            if not isinstance(current, list):
                raise ApiError(404, "Không có bộ dữ liệu dạng danh sách: " + name)
            for row in current:
                if isinstance(row, dict) and str(row.get("id")) == str(item_id):
                    return json.loads(json.dumps(row, ensure_ascii=False)), self.rev
            raise ApiError(404, "Không tìm thấy bản ghi " + str(item_id) + " trong " + name + ".")

    # ---------- ghi ----------
    @staticmethod
    def _check_id(value):
        if value is None:
            raise ApiError(400, "Bản ghi cần có trường id.")
        if isinstance(value, bool) or not isinstance(value, (str, int, float)):
            raise ApiError(400, "Trường id không hợp lệ.")
        if isinstance(value, str) and not value.strip():
            raise ApiError(400, "Trường id không được để trống.")
        return value

    @staticmethod
    def _find_index(rows, item_id):
        for index, row in enumerate(rows):
            if isinstance(row, dict) and str(row.get("id")) == str(item_id):
                return index
        return -1

    def _merge_object(self, name, current, changes):
        merged = dict(current)
        merged.update(changes)
        if merged == current:
            return current, self.rev
        self._commit(name, merged, current)
        return merged, self.rev

    def upsert(self, name, record, forced_id=None):
        """Thêm mới hoặc thay thế theo id (idempotent — không bao giờ nhân bản bản ghi)."""
        if not isinstance(record, dict):
            raise ApiError(400, "Bản ghi phải là một đối tượng JSON.")
        with self.lock:
            if name not in self.data:
                raise ApiError(404, "Không có bộ dữ liệu: " + name)
            current = self.data[name]
            if forced_id is not None:
                record = dict(record)
                record["id"] = forced_id
            if isinstance(current, dict):
                return self._merge_object(name, current, record)
            if not isinstance(current, list):
                raise ApiError(400, "Bộ dữ liệu không hỗ trợ ghi: " + name)
            record = dict(record)
            record["id"] = self._check_id(record.get("id"))
            index = self._find_index(current, record["id"])
            if index >= 0:
                if current[index] == record:
                    return current[index], self.rev
                rows = list(current)
                rows[index] = record
            else:
                rows = list(current) + [record]
            self._commit(name, rows, current)
            return record, self.rev

    def patch(self, name, item_id, changes, create=True):
        """Cập nhật một phần bản ghi theo id; tạo mới nếu chưa có (giống JSON Server PATCH)."""
        if not isinstance(changes, dict):
            raise ApiError(400, "Dữ liệu cập nhật phải là một đối tượng JSON.")
        with self.lock:
            if name not in self.data:
                raise ApiError(404, "Không có bộ dữ liệu: " + name)
            current = self.data[name]
            if isinstance(current, dict):
                if item_id is None:
                    return self._merge_object(name, current, changes)
                raise ApiError(400, "Bộ dữ liệu " + name + " không hỗ trợ PATCH theo id.")
            if not isinstance(current, list):
                raise ApiError(400, "Bộ dữ liệu không hỗ trợ ghi: " + name)
            index = self._find_index(current, item_id)
            if index < 0:
                if not create:
                    raise ApiError(404, "Không tìm thấy bản ghi " + str(item_id) + " trong " + name + ".")
                record = dict(changes)
                record["id"] = self._check_id(item_id)
                rows = list(current) + [record]
                self._commit(name, rows, current)
                return record, self.rev
            merged = dict(current[index])
            merged.update(changes)
            merged["id"] = current[index].get("id")
            if merged == current[index]:
                return current[index], self.rev
            rows = list(current)
            rows[index] = merged
            self._commit(name, rows, current)
            return merged, self.rev

    def delete(self, name, item_id):
        """Xóa mọi bản ghi trùng id; trả về số bản ghi đã xóa (0 nếu không có)."""
        with self.lock:
            if name not in self.data:
                raise ApiError(404, "Không có bộ dữ liệu: " + name)
            current = self.data[name]
            if not isinstance(current, list):
                raise ApiError(400, "Không thể xóa cả bộ dữ liệu: " + name)
            kept = [row for row in current if not (isinstance(row, dict) and str(row.get("id")) == str(item_id))]
            removed = len(current) - len(kept)
            if removed:
                self._commit(name, kept, current)
            return removed, self.rev

    # ---------- tệp đính kèm ----------
    def save_file(self, file_id, name, mime, blob):
        if not FILE_ID_RE.match(file_id or ""):
            raise ApiError(400, "Mã tệp không hợp lệ.")
        meta = {
            "id": file_id,
            "name": name or file_id,
            "mime": mime or "application/octet-stream",
            "size": len(blob),
            "storage": "server",
            "uploadedAt": iso_now(),
        }
        with self.lock:
            os.makedirs(self.upload_dir, exist_ok=True)
            with open(os.path.join(self.upload_dir, file_id + ".bin"), "wb") as handle:
                handle.write(blob)
            with open(os.path.join(self.upload_dir, file_id + ".json"), "w", encoding="utf-8") as handle:
                json.dump(meta, handle, ensure_ascii=False)
        return meta

    def read_file(self, file_id):
        if not FILE_ID_RE.match(file_id or ""):
            raise ApiError(400, "Mã tệp không hợp lệ.")
        meta_path = os.path.join(self.upload_dir, file_id + ".json")
        bin_path = os.path.join(self.upload_dir, file_id + ".bin")
        with self.lock:
            if not (os.path.exists(meta_path) and os.path.exists(bin_path)):
                raise ApiError(404, "Không tìm thấy tệp trên máy chủ.")
            with open(meta_path, "r", encoding="utf-8") as handle:
                meta = json.load(handle)
            with open(bin_path, "rb") as handle:
                blob = handle.read()
        return meta, blob

    def delete_file(self, file_id):
        if not FILE_ID_RE.match(file_id or ""):
            raise ApiError(400, "Mã tệp không hợp lệ.")
        with self.lock:
            for suffix in (".bin", ".json"):
                path = os.path.join(self.upload_dir, file_id + suffix)
                if os.path.exists(path):
                    try:
                        os.remove(path)
                    except OSError:
                        pass


class CalculusLabHandler(SimpleHTTPRequestHandler):
    server_version = "CalculusLab/" + SERVER_VERSION
    store = None  # type: DataStore

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=APP_DIR, **kwargs)

    # ---------- log ----------
    def log_message(self, fmt, *args):
        # Polling /api/meta mỗi 2 giây từ nhiều máy sẽ làm ngập log -> chỉ log thay đổi dữ liệu.
        return

    def log_error(self, fmt, *args):
        try:
            sys.stderr.write("[%s] %s\n" % (time.strftime("%H:%M:%S"), fmt % args))
        except Exception:
            pass

    def _log_change(self, action, name, detail=""):
        try:
            print("[%s] %-6s %-22s %s" % (time.strftime("%H:%M:%S"), action, name, detail), flush=True)
        except Exception:
            pass

    # ---------- tiện ích phản hồi ----------
    def end_headers(self):
        if not getattr(self, "_no_store", False):
            # Tệp tĩnh: luôn kiểm tra lại để máy khác nhận bản JS/CSS mới ngay.
            self.send_header("Cache-Control", "no-cache, must-revalidate")
        # Dấu hiệu nhận diện server.py trên MỌI phản hồi (kể cả tệp tĩnh).
        # Nhờ vậy client chỉ cần HEAD db.json để biết có máy chủ dùng chung hay không,
        # không tạo request 404 trong console khi chạy bằng web server tĩnh thuần.
        self.send_header("X-CL-Server", SERVER_NAME)
        super().end_headers()

    def _is_api(self):
        path = urllib.parse.urlsplit(self.path).path
        return path == "/api" or path.startswith("/api/")

    def _send(self, status, body, content_type="application/json; charset=utf-8", headers=None, no_store=True, rev=None):
        if isinstance(body, str):
            body = body.encode("utf-8")
        self._no_store = bool(no_store)
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        if no_store:
            self.send_header("Cache-Control", "no-store")
        if self._is_api():
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Content-Type, Accept, X-CL-File-Id, X-CL-File-Name, X-CL-File-Mime")
            self.send_header("Access-Control-Expose-Headers", "X-CL-Rev, X-CL-Updated, X-CL-Server, Content-Disposition")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header("X-CL-Rev", str(self.store.rev if rev is None else rev))
        for key, value in (headers or {}).items():
            self.send_header(key, value)
        self.end_headers()
        if self.command != "HEAD":
            try:
                self.wfile.write(body)
            except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
                pass

    def _api_json(self, status, payload, rev=None, headers=None):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self._send(status, body, "application/json; charset=utf-8", headers=headers, no_store=True, rev=rev)

    # ---------- HTTP methods ----------
    def do_OPTIONS(self):
        self._no_store = True
        self.send_response(204)
        if self._is_api():
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Content-Type, Accept, X-CL-File-Id, X-CL-File-Name, X-CL-File-Mime")
            self.send_header("Access-Control-Max-Age", "600")
        self.send_header("Content-Length", "0")
        self.end_headers()

    def do_GET(self):
        self._no_store = False
        if self._is_api():
            self._handle_api("GET")
            return
        super().do_GET()

    def do_HEAD(self):
        self._no_store = False
        if self._is_api():
            self._handle_api("HEAD")
            return
        super().do_HEAD()

    def do_POST(self):
        self._no_store = False
        if not self._is_api():
            self._api_json(404, {"ok": False, "error": "Chỉ hỗ trợ ghi qua /api."})
            return
        self._handle_api("POST")

    def do_PUT(self):
        self._no_store = False
        if not self._is_api():
            self._api_json(404, {"ok": False, "error": "Chỉ hỗ trợ ghi qua /api."})
            return
        self._handle_api("PUT")

    def do_PATCH(self):
        self._no_store = False
        if not self._is_api():
            self._api_json(404, {"ok": False, "error": "Chỉ hỗ trợ ghi qua /api."})
            return
        self._handle_api("PATCH")

    def do_DELETE(self):
        self._no_store = False
        if not self._is_api():
            self._api_json(404, {"ok": False, "error": "Chỉ hỗ trợ ghi qua /api."})
            return
        self._handle_api("DELETE")

    # ---------- API ----------
    def _handle_api(self, method):
        try:
            self._dispatch(method)
        except ApiError as error:
            self._api_json(error.status, {"ok": False, "error": error.message})
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
            pass
        except Exception as error:  # noqa: BLE001 - trả lỗi JSON thay vì ngắt kết nối
            traceback.print_exc()
            try:
                self._api_json(500, {"ok": False, "error": "Lỗi máy chủ: " + str(error)})
            except Exception:
                pass

    def _read_body(self):
        header = self.headers.get("Content-Length")
        try:
            length = int(header) if header else 0
        except (TypeError, ValueError):
            raise ApiError(400, "Content-Length không hợp lệ.")
        if length < 0 or length > MAX_BODY:
            raise ApiError(413, "Dữ liệu gửi lên vượt quá giới hạn cho phép.")
        return self.rfile.read(length) if length else b""

    def _read_json(self):
        raw = self._read_body()
        if not raw:
            return {}
        try:
            return json.loads(raw.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            raise ApiError(400, "Nội dung JSON không hợp lệ.")

    def _dispatch(self, method):
        parsed = urllib.parse.urlsplit(self.path)
        parts = [urllib.parse.unquote(part) for part in parsed.path.split("/") if part]
        parts = parts[1:] if parts and parts[0] == "api" else []

        if not parts:
            self._api_json(200, {
                "name": SERVER_NAME,
                "version": SERVER_VERSION,
                "rev": self.store.rev,
                "endpoints": ["/api/health", "/api/meta", "/api/db", "/api/<collection>[/<id>]", "/api/files"],
            })
            return

        head = parts[0]
        if head == "health" and method in ("GET", "HEAD"):
            self._api_json(200, self.store.meta())
            return
        if head == "meta" and method in ("GET", "HEAD"):
            meta = self.store.meta()
            self._api_json(200, {"name": SERVER_NAME, "rev": meta["rev"], "updatedAt": meta["updatedAt"]}, rev=meta["rev"])
            return
        if head == "db" and method in ("GET", "HEAD"):
            data, rev, updated_at = self.store.snapshot()
            self._api_json(200, data, rev=rev, headers={"X-CL-Updated": updated_at})
            return
        if head == "files":
            self._handle_files(method, parts[1:])
            return

        name = head
        if len(parts) > 2:
            raise ApiError(404, "Đường dẫn API không hợp lệ.")
        if not self.store.has_collection(name):
            raise ApiError(404, "Không có bộ dữ liệu: " + name)
        item_id = parts[1] if len(parts) == 2 else None

        if method in ("GET", "HEAD"):
            if item_id is None:
                value, rev = self.store.collection(name)
            else:
                value, rev = self.store.item(name, item_id)
            self._api_json(200, value, rev=rev)
            return

        if method in ("POST", "PUT"):
            payload = self._read_json()
            if not isinstance(payload, dict):
                raise ApiError(400, "Bản ghi phải là một đối tượng JSON.")
            record, rev = self.store.upsert(name, payload, forced_id=item_id)
            self._log_change(method, name, str(record.get("id", "")) if isinstance(record, dict) else "")
            self._api_json(201 if method == "POST" and item_id is None else 200, record, rev=rev)
            return

        if method == "PATCH":
            payload = self._read_json()
            if not isinstance(payload, dict):
                raise ApiError(400, "Dữ liệu cập nhật phải là một đối tượng JSON.")
            if item_id is None:
                record, rev = self.store.patch(name, None, payload)
            else:
                record, rev = self.store.patch(name, item_id, payload)
            self._log_change("PATCH", name, str(record.get("id", name)) if isinstance(record, dict) else name)
            self._api_json(200, record, rev=rev)
            return

        if method == "DELETE":
            if item_id is None:
                raise ApiError(405, "Không hỗ trợ xóa cả bộ dữ liệu qua API.")
            removed, rev = self.store.delete(name, item_id)
            self._log_change("DELETE", name, "%s (đã xóa %d)" % (item_id, removed))
            self._api_json(200, {"ok": True, "id": item_id, "removed": removed}, rev=rev)
            return

        raise ApiError(405, "Phương thức " + method + " không được hỗ trợ.")

    def _handle_files(self, method, rest):
        if method == "POST" and not rest:
            blob = self._read_body()
            if not blob:
                raise ApiError(400, "Tệp rỗng.")
            file_id = self.headers.get("X-CL-File-Id") or ("file-" + secrets.token_hex(12))
            try:
                name = urllib.parse.unquote(self.headers.get("X-CL-File-Name") or "")
            except Exception:
                name = ""
            mime = self.headers.get("X-CL-File-Mime") or "application/octet-stream"
            meta = self.store.save_file(file_id, name, mime, blob)
            self._log_change("UPLOAD", "files", "%s (%d KB)" % (file_id, max(1, len(blob) // 1024)))
            self._api_json(201, meta)
            return
        if len(rest) != 1:
            raise ApiError(404, "Đường dẫn tệp không hợp lệ.")
        file_id = rest[0]
        if method in ("GET", "HEAD"):
            meta, blob = self.store.read_file(file_id)
            content_type = meta.get("mime") or "application/octet-stream"
            if content_type.startswith("text/") and "charset" not in content_type:
                content_type += "; charset=utf-8"
            disposition = "inline; filename*=UTF-8''" + urllib.parse.quote(meta.get("name") or file_id)
            self._send(200, blob, content_type, headers={"Content-Disposition": disposition}, no_store=True)
            return
        if method == "DELETE":
            self.store.delete_file(file_id)
            self._log_change("DELETE", "files", file_id)
            self._api_json(200, {"ok": True, "id": file_id})
            return
        raise ApiError(405, "Phương thức không được hỗ trợ cho tệp.")


def build_server(host, port, store):
    handler = type("BoundCalculusLabHandler", (CalculusLabHandler,), {"store": store})
    httpd = ThreadingHTTPServer((host, port), handler)
    httpd.daemon_threads = True
    return httpd


def lan_addresses():
    found = set()
    try:
        probe = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        try:
            probe.connect(("10.255.255.255", 1))
            found.add(probe.getsockname()[0])
        finally:
            probe.close()
    except OSError:
        pass
    try:
        for info in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET):
            found.add(info[4][0])
    except OSError:
        pass
    return sorted(ip for ip in found if ip and not ip.startswith("127."))


def print_banner(port, store, backup_path, host):
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
    line = "=" * 64
    print(line)
    print(" CalculusLab - MAY CHU DU LIEU DUNG CHUNG")
    print(line)
    print(" Thu muc web : " + APP_DIR)
    print(" Du lieu     : " + store.db_path)
    if backup_path:
        print(" Sao luu     : " + backup_path)
    print(" Tep dinh kem: " + store.upload_dir)
    print(" API         : /api (health, meta, db, <collection>, files)")
    print("-" * 64)
    print(" May nay                 : http://localhost:%d/" % port)
    if host in ("0.0.0.0", "::", ""):
        addresses = lan_addresses()
        if addresses:
            for ip in addresses:
                print(" May khac trong mang LAN : http://%s:%d/" % (ip, port))
        else:
            print(" (Khong tim thay dia chi LAN - hay kiem tra Wi-Fi/Ethernet)")
    else:
        print(" Dia chi lang nghe       : http://%s:%d/" % (host, port))
    print("-" * 64)
    print(" Huong dan: mo dia chi tren o MOI MAY (cung Wi-Fi/LAN) -> dang nhap")
    print(" Giao vien dang bai -> may Sinh vien tu dong nhan sau ~2 giay.")
    print(" Nhan Ctrl+C de dung may chu.")
    print(line, flush=True)


def main(argv=None):
    parser = argparse.ArgumentParser(description="Máy chủ dùng chung CalculusLab (website tĩnh + REST API + tệp đính kèm).")
    parser.add_argument("--host", default="0.0.0.0", help="Địa chỉ lắng nghe (mặc định 0.0.0.0 để máy khác trong LAN truy cập được).")
    parser.add_argument("--port", type=int, default=8787, help="Cổng máy chủ (mặc định 8787).")
    parser.add_argument("--db", default=os.path.join(APP_DIR, "db.json"), help="Tệp dữ liệu dùng chung (mặc định db.json cạnh server.py).")
    parser.add_argument("--uploads", default="", help="Thư mục lưu tệp đính kèm (mặc định uploads/ cạnh tệp dữ liệu).")
    parser.add_argument("--no-backup", action="store_true", help="Không tạo db.backup.json khi khởi động lần đầu.")
    parser.add_argument("--open", action="store_true", help="Tự mở trình duyệt trên máy chủ sau khi chạy.")
    args = parser.parse_args(argv)

    db_path = os.path.abspath(args.db)
    if not os.path.exists(db_path):
        print("Không tìm thấy tệp dữ liệu: " + db_path, file=sys.stderr)
        return 1
    upload_dir = os.path.abspath(args.uploads) if args.uploads else os.path.join(os.path.dirname(db_path), "uploads")

    backup_path = ""
    if not args.no_backup:
        candidate = os.path.join(os.path.dirname(db_path), "db.backup.json")
        try:
            if not os.path.exists(candidate):
                shutil.copy2(db_path, candidate)
                backup_path = candidate + " (vừa tạo)"
        except OSError as error:
            print("Cảnh báo: không tạo được bản sao lưu: " + str(error), file=sys.stderr)

    try:
        store = DataStore(db_path, upload_dir)
    except Exception as error:  # noqa: BLE001
        print("Không đọc được dữ liệu: " + str(error), file=sys.stderr)
        return 1

    try:
        httpd = build_server(args.host, args.port, store)
    except OSError as error:
        print("Không mở được cổng %d trên %s: %s" % (args.port, args.host, error), file=sys.stderr)
        print("Gợi ý: chạy lại với cổng khác, ví dụ: python server.py --port 8788", file=sys.stderr)
        return 1

    print_banner(args.port, store, backup_path, args.host)
    if args.open:
        try:
            webbrowser.open("http://localhost:%d/" % args.port)
        except Exception:
            pass
    try:
        httpd.serve_forever(poll_interval=0.25)
    except KeyboardInterrupt:
        print("\nĐang dừng máy chủ CalculusLab...")
    finally:
        httpd.server_close()
    return 0


if __name__ == "__main__":
    sys.exit(main())
