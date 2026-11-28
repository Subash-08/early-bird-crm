const sharp = require('sharp');
const fs = require('node:fs');
(async () => {
 for(const [file,size,pad] of [['favicon-32.png',32,2],['apple-touch-icon.png',180,20],['icon-192.png',192,22],['icon-512.png',512,58],['icon-maskable-512.png',512,110]]) {
  await sharp('public/earlybird-vacations-mark.png').resize(size-pad*2,size-pad*2,{fit:'contain',background:'#ffffff'}).extend({top:pad,bottom:pad,left:pad,right:pad,background:'#ffffff'}).png().toFile('public/'+file);
 }
 const data = fs.readFileSync('public/icon-192.png').toString('base64');
 for(const file of ['icon.svg','icon-maskable.svg']) fs.writeFileSync('public/'+file,`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192 192"><rect width="192" height="192" fill="white"/><image width="192" height="192" href="data:image/png;base64,${data}"/></svg>`);
})().catch(error=>{ console.error(error.message); process.exitCode=1; });
