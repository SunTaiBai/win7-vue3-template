/**
 * @file 本地配置文件读取，供布局、主题和文档设计器使用。
 * @author SGJ
 */
/** 通过本地 Response 按 UTF-8 解码，兼容没有 Blob.text() 的 Chromium 72，不发起请求。 */
export function readTextFile(file: Blob): Promise<string> {
  return new Response(file).text()
}
