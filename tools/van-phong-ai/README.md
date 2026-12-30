# Văn phòng AI

Công cụ xem đội 4 agent (Planner, Coder, Tester, Reviewer) đang làm gì, dưới dạng văn phòng 3D isometric.
Ứng dụng chỉ đọc `.handoff/` của thư mục dự án bạn chọn, mỗi 1,5 giây. Không ghi gì vào thư mục đó.

## Chạy

```
npm install
npm run dev      # mở địa chỉ localhost được in ra
npm run build
npm test
```

Cần Chrome hoặc Edge (File System Access API) và chạy qua `localhost` (secure context).
Trình duyệt khác vẫn dùng được nút "Xem thử".

Kéo để di chuyển, cuộn để zoom, tên và trạng thái luôn hiện trên đầu nhân vật, bấm vào để xem thêm vai trò.

## Quy tắc đoán bước

Lấy file sửa gần nhất (`lastModified`); trùng thời điểm thì ưu tiên file đứng sau trong bảng.

| Tình huống | Kết quả |
|---|---|
| Không có `.handoff/` | Mọi agent rảnh |
| `.handoff/` chưa có file nào đã biết | Planner đang làm |
| `ke-hoach.md` | Coder làm; nếu có `CÂU HỎI CÒN BỎ NGỎ` thì chờ sếp |
| `thay-doi.md` | Tester làm |
| `ket-qua-test.md` | Dòng đầu `KET QUA: DAT` thì Reviewer làm, ngược lại dừng |
| `diff.patch` | Reviewer làm |
| `danh-gia.md` | Reviewer bàn giao cho sếp |

## Giới hạn đã biết

- Không thấy tiến trình bên trong một bước. Ví dụ khi coder đang sửa ở `/doi-sua` mà chưa ghi lại `thay-doi.md`, app vẫn hiện bước cũ.
- `ke-hoach.md` chỉ cần chứa cụm `CÂU HỎI CÒN BỎ NGỎ` là được coi là đang chờ sếp, kể cả khi mục đó ghi "không có".
- Tải lại trang thì phải chọn lại thư mục.
- Phần 3D không có test tự động.
