/**
 * @file 定位 src 内图标字面量，忽略注释、样式和纯类型声明。
 * @author SGJ
 */
import { NodeTypes } from '@vue/compiler-dom'
import { parse } from 'vue/compiler-sfc'

import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import ts from 'typescript'

import { iconSets } from '../src/components/icons/names'

import type { IconSite, IconUsage } from '../types/icon-analysis'
import type { TemplateChildNode } from '@vue/compiler-dom'

const knownPrefix = new RegExp(`^(?:${Object.keys(iconSets).join('|')}):`)

export function scanIconSource(file: string, source: string) {
  const references: IconSite[] = []
  const dynamic: IconSite[] = []
  const lines = source.split('\n')
  const absolute = resolve(file).replaceAll('\\', '/')
  const path = absolute
    .split('/')
    .map((part) => (/^[a-z]:$/i.test(part) ? part : encodeURIComponent(part)))
    .join('/')

  function record(name: string, offset: number, partial = false, explicit = false) {
    if (!explicit && !knownPrefix.test(name)) {
      return
    }
    const before = source.slice(0, offset)
    const line = before.split('\n').length
    const column = offset - before.lastIndexOf('\n')
    const editor = `vscode://file/${path.replace(/^\//, '')}:${line}:${column}`
    const snippet = lines[line - 1]?.trim() ?? ''
    // 独立保存的图库前缀常用于稍后的拼接。直接写在图标属性中仍按错误名称报告。
    const target = partial || (!explicit && name.endsWith(':')) ? dynamic : references
    target.push({ name, file, line, column, snippet, editor })
  }

  function script(code: string, start: number, prop = false) {
    if (!prop && !code.includes(':')) {
      return
    }
    const tree = ts.createSourceFile(
      file,
      code,
      ts.ScriptTarget.Latest,
      true,
      file.endsWith('x')
        ? ts.ScriptKind.TSX
        : file.endsWith('.json')
          ? ts.ScriptKind.JSON
          : ts.ScriptKind.TS,
    )
    function visit(node: ts.Node) {
      if (ts.isTypeNode(node) || ts.isImportDeclaration(node)) {
        return
      }
      if (ts.isTemplateExpression(node)) {
        const head = node.head.text
        if (knownPrefix.test(head) || (prop && node.parent === tree.statements[0])) {
          record(head, start + node.getStart(tree) + 1, true, true)
        }
      }
      if (ts.isStringLiteralLike(node)) {
        const parent = node.parent
        const offset = start + node.getStart(tree) + 1
        const joined =
          ts.isBinaryExpression(parent) && parent.operatorToken.kind === ts.SyntaxKind.PlusToken
        const iconField =
          ts.isPropertyAssignment(parent) &&
          parent.initializer === node &&
          /^(?:icon|fallback)$/.test(parent.name.getText(tree).replace(/['"]/g, '')) &&
          /^[a-z0-9-]+:/i.test(node.text)
        const direct = prop && ts.isExpressionStatement(parent)
        record(node.text, offset, joined, direct || iconField)
      }
      ts.forEachChild(node, visit)
    }
    visit(tree)
  }

  function visitTemplate(node: TemplateChildNode) {
    if (node.type === NodeTypes.INTERPOLATION) {
      script(node.content.loc.source, node.content.loc.start.offset)
    }
    if (node.type !== NodeTypes.ELEMENT) {
      return
    }
    const appIcon = /^(app-icon|appicon)$/i.test(node.tag)
    for (const attr of node.props) {
      if (attr.type === NodeTypes.ATTRIBUTE && attr.value) {
        const { content, loc } = attr.value
        record(
          content,
          loc.start.offset + (/^["']/.test(loc.source) ? 1 : 0),
          false,
          appIcon && (attr.name === 'name' || attr.name === 'fallback'),
        )
      }
      if (attr.type === NodeTypes.DIRECTIVE && attr.exp) {
        const { source: expression, start } = attr.exp.loc
        const prop =
          appIcon && attr.name === 'bind' && /^(name|fallback)$/.test(attr.arg?.loc.source ?? '')
        script(expression, start.offset, prop)
      }
    }
    node.children.forEach(visitTemplate)
  }

  if (file.endsWith('.vue')) {
    const { descriptor } = parse(source, { filename: file })
    for (const block of [descriptor.script, descriptor.scriptSetup]) {
      if (block) {
        script(block.content, block.loc.start.offset)
      }
    }
    descriptor.template?.ast?.children.forEach(visitTemplate)
  } else {
    script(source, 0)
  }
  return { references, dynamic }
}

export function projectIcons(extra: string[]): IconUsage {
  const references: IconSite[] = []
  const dynamic: IconSite[] = []
  function visit(dir: string) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const file = `${dir}/${entry.name}`
      if (entry.isDirectory()) {
        visit(file)
      } else if (
        entry.isFile() &&
        /\.(?:vue|[jt]sx?|json)$/.test(file) &&
        !file.endsWith('.d.ts')
      ) {
        const source = readFileSync(file, 'utf8')
        if (!knownSource.test(source)) {
          continue
        }
        const found = scanIconSource(file, source)
        references.push(...found.references)
        dynamic.push(...found.dynamic)
      }
    }
  }
  const knownSource = new RegExp(
    `['"\x60](?:${Object.keys(iconSets).join('|')}):|<app-?icon\\b|\\b(?:icon|fallback)['"]?\\s*:\\s*['"\x60]`,
    'i',
  )
  visit('src')
  return { references, dynamic, extra: [...new Set(extra)] }
}
