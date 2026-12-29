---
description: Chạy dây chuyền planner, coder, tester, reviewer cho một tính năng
argument-hint: <mô tả tính năng>
disable-model-invocation: true
---

Yêu cầu: $ARGUMENTS

Bạn là người điều phối. Chạy tuần tự, đợi mỗi subagent xong rồi mới sang bước sau. Không tự làm thay subagent.

0. Chạy `git status`. Nếu đang ở `main` hoặc `master`, hoặc có thay đổi chưa commit, dừng và báo tôi. Tạo `.handoff/` nếu chưa có, xoá các file cũ bên trong.
1. Gọi subagent `planner` với nguyên văn yêu cầu. Kiểm tra `.handoff/ke-hoach.md` đã có.
2. Đọc kế hoạch. Nếu có mục `CÂU HỎI CÒN BỎ NGỎ`, dừng và đưa câu hỏi cho tôi.
3. Gọi subagent `coder`. Kiểm tra `.handoff/thay-doi.md` đã có.
4. Gọi subagent `tester`. Đọc dòng đầu của `.handoff/ket-qua-test.md`. Nếu không phải `KET QUA: DAT`, dừng và báo nguyên nhân.
5. Chạy `git add -N .` rồi `git diff > .handoff/diff.patch`.
6. Gọi subagent `reviewer`. Ghi nguyên văn kết quả vào `.handoff/danh-gia.md`.
7. Báo tôi phán quyết và các vấn đề còn lại. Nếu là `CAN SUA` hoặc `CHAN`, dừng và đợi tôi quyết định.

Không commit, merge hay push.
