/**
 * @file 手动同步图标声明或在类型检查前同步。
 * @author SGJ
 */
import { iconFiles } from './iconLibrary'
import { writeIconTypes } from './iconTypes'

const names = JSON.parse(iconFiles().get('index.json') ?? '[]') as string[]
writeIconTypes(names)
process.stdout.write(`已同步 ${names.length} 个本地图标的类型声明\n`)
