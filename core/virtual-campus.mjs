import {readFileSync} from 'node:fs'
import {createCampus} from './campus.mjs'

const read=name=>JSON.parse(readFileSync(new URL(name,import.meta.url),'utf8'))
export function virtualData(){
 const {files,connectors}=read('virtual-campus.json')
 return {buildings:files.map(read),connectors}
}
export function virtualCampus(){
 const {buildings,connectors}=virtualData()
 return createCampus(buildings,connectors)
}
