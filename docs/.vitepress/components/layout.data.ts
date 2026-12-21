/**
 * @file 从项目 TypeScript 类型构建文档校验规则，浏览器无需加载编译器。
 * @author SGJ
 */
import { resolve } from 'node:path'
import process from 'node:process'
import ts from 'typescript'

import type { Rule } from './validation'

declare const data: Rule[]
export { data }
export default {
  watch: ['../../../src/layouts/**/*.ts', '../../../src/core/theme/types.ts'],
  load() {
    const root = process.cwd()
    const config = ts.readConfigFile(resolve(root, 'tsconfig.json'), ts.sys.readFile)
    const options = ts.convertCompilerOptionsFromJson(config.config.compilerOptions, root).options
    const path = resolve(root, 'src/layouts/project.ts')
    const program = ts.createProgram([path], { ...options, types: [] })
    const checker = program.getTypeChecker()
    const source = program.getSourceFile(path)
    const project = source?.statements.find(
      (node) => ts.isInterfaceDeclaration(node) && node.name.text === 'LayoutProject',
    )
    if (!project || !source) throw Error('找不到 LayoutProject 类型')
    const location = source
    const rules: Rule[] = []
    const seen = new Map<ts.Type, number>()
    /** 类型图按引用去重。数字为目标规则索引，联合类型按分支校验。 */
    function visit(type: ts.Type): number {
      const found = seen.get(type)
      if (found !== undefined) return found
      const rule: Rule = {}
      const id = rules.push(rule) - 1
      seen.set(type, id)
      if (type.isUnion())
        rule.one = type.types.filter((t) => !(t.flags & ts.TypeFlags.Undefined)).map(visit)
      else if (type.isLiteral()) rule.literal = type.value as string | number
      else if (type.flags & ts.TypeFlags.BooleanLiteral)
        rule.literal = checker.typeToString(type) === 'true'
      else if (type.flags & ts.TypeFlags.TemplateLiteral)
        rule.prefix = (type as ts.TemplateLiteralType).texts[0]
      else if (checker.isArrayType(type) || checker.isTupleType(type)) {
        const item = checker.getIndexTypeOfType(type, ts.IndexKind.Number)
        if (!item) throw Error('无法推断配置数组元素类型')
        rule.array = visit(item)
        if (checker.isTupleType(type))
          rule.size = checker.getTypeArguments(type as ts.TypeReference).length
      } else if (type.flags & ts.TypeFlags.Object || type.isIntersection()) {
        rule.props = {}
        for (const prop of type.getProperties()) {
          rule.props[prop.name] = visit(checker.getTypeOfSymbolAtLocation(prop, location))
          if (!(prop.flags & ts.SymbolFlags.Optional)) (rule.required ??= []).push(prop.name)
        }
        const index = type.getStringIndexType() ?? type.getNumberIndexType()
        if (index) rule.values = visit(index)
      } else rule.kind = checker.typeToString(type)
      return id
    }
    visit(checker.getTypeAtLocation(project))
    return rules
  },
}
