// 返回 SVG 路径。两条趋势线和实时数据缩略图复用同一个模拟信号。
export function curve(offset: number, line: number, base: number, shift = 0) {
  const phase = offset * 0.5 + line * 0.4 + shift
  return Array.from({ length: 121 }, (_, i) => {
    const x = i / 120
    const y =
      base -
      x * 16 +
      Math.sin(x * 12 + phase) * 8 -
      Math.sin(x * 29 + phase) * 3 +
      Math.cos(x * 55 + phase) * 1.1 +
      Math.cos(x * 5) * 6
    return `${(i ? 'L' : 'M') + (x * 100).toFixed(2)} ${y.toFixed(2)}`
  }).join('')
}
