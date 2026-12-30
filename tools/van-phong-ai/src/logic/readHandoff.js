import { HANDOFF_FILES } from './stage.js'

const ignoreNotFound = (error) => {
  if (error.name !== 'NotFoundError') throw error
  return null
}

// Chỉ đọc. Trả null nếu thư mục dự án không có .handoff/.
export async function readHandoff(dirHandle) {
  const dir = await dirHandle.getDirectoryHandle('.handoff').catch(ignoreNotFound)
  if (!dir) return null
  const files = {}
  for (const name of HANDOFF_FILES) {
    const file = await dir.getFileHandle(name).then((h) => h.getFile()).catch(ignoreNotFound)
    if (!file) continue
    // diff.patch có thể rất lớn, chỉ cần thời điểm sửa.
    files[name] = { text: name === 'diff.patch' ? '' : await file.text(), lastModified: file.lastModified }
  }
  return files
}
