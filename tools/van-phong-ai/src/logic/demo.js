const steps = [
  ['ke-hoach.md', '# Kế hoạch'],
  ['thay-doi.md', '# Thay đổi'],
  ['ket-qua-test.md', 'KET QUA: DAT'],
  ['diff.patch', ''],
  ['danh-gia.md', 'PHAN QUYET: CHOT'],
]

// Mỗi phần tử là một trạng thái .handoff/ giả, bắt đầu từ thư mục rỗng.
export const DEMO_STEPS = [{}]
steps.forEach(([name, text], i) => {
  DEMO_STEPS.push({ ...DEMO_STEPS[i], [name]: { text, lastModified: i + 1 } })
})
