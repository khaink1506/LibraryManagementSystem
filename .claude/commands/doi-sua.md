---
description: Sửa lại theo test trượt hoặc đánh giá của reviewer, rồi kiểm tra lại
argument-hint: "[ghi chú thêm, có thể bỏ trống]"
disable-model-invocation: true
---

Ghi chú thêm: $ARGUMENTS

Bạn là người điều phối. Chạy tuần tự, không tự làm thay subagent. Không xoá file trong `.handoff/`.

0. Chạy `git status`. Nếu đang ở `main` hoặc `master`, dừng. Nếu thiếu `ke-hoach.md`, hoặc không có cả `danh-gia.md` lẫn `ket-qua-test.md` trong `.handoff/`, dừng và bảo tôi chạy `/doi-lam` trước.
1. Gọi subagent `coder` ở chế độ sửa lại, kèm ghi chú thêm nếu có.
2. Gọi subagent `tester` chạy lại. Nếu dòng đầu của `ket-qua-test.md` không phải `KET QUA: DAT`, dừng và báo nguyên nhân.
3. Chạy `git add -N .` rồi `git diff > .handoff/diff.patch` để tạo lại diff mới.
4. Gọi subagent `reviewer`. Ghi nguyên văn kết quả vào `.handoff/danh-gia.md`.
5. Báo phán quyết rồi dừng. Không tự chạy thêm vòng sửa nào.

Không commit, merge hay push.
