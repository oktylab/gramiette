// node tools/look.mjs name from to n : one row of moments
import {readFileSync,writeFileSync} from 'node:fs';import {still} from './frame.mjs';import {execFileSync} from 'node:child_process'
const th=readFileSync('foods/theme.css','utf8'),rows=process.argv.slice(2).map((a)=>a.split(':'));let o=''
rows.forEach(([f,a,b,n=10],i)=>{const s=readFileSync('foods/'+f+'.svg','utf8'),L=+/--loop:\s*([\d.]+)s/.exec(s)[1];for(let k=0;k<n;k++)o+=`<svg x="${k*160}" y="${i*160}" width="156" height="156" overflow="hidden">`+still(s,th,(+a+(b-a)*k/n)*L,{prefix:'q'+i+'-'+k+'-'}).replace('<svg','<svg width="156" height="156"')+'</svg>'})
writeFileSync('out/q.svg',`<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="${rows.length*160}"><rect width="100%" height="100%" fill="#1b1b1b"/>${o}</svg>`);execFileSync('resvg',['out/q.svg','out/q.png'])
