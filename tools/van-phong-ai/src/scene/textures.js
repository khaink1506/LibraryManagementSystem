import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three'

// Mỗi texture phủ một ô lưới, repeat là số ô của mặt sàn.
function makeTexture([repeatX, repeatY], draw) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  draw(canvas.getContext('2d'))
  const texture = new CanvasTexture(canvas)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.colorSpace = SRGBColorSpace
  texture.repeat.set(repeatX, repeatY)
  texture.anisotropy = 8
  return texture
}

export const woodTexture = (repeat) => makeTexture(repeat, (g) => {
  const planks = ['#e8cfa4', '#dcbf8f', '#e3c799', '#d9bb8a']
  planks.forEach((color, i) => {
    const x = i * 64
    g.fillStyle = color
    g.fillRect(x, 0, 64, 256)
    g.fillStyle = '#b8966a'
    g.fillRect(x, 0, 2, 256)
    g.fillRect(x, (i * 97 + 40) % 256, 64, 2)
  })
})

export const tileTexture = (repeat) => makeTexture(repeat, (g) => {
  g.fillStyle = '#d3d1cc'
  g.fillRect(0, 0, 256, 256)
  g.fillStyle = '#f1f0ec'
  g.fillRect(3, 3, 250, 250)
})
