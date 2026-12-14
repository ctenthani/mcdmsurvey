const fs=require('node:fs');
const {introHtml}=require('../dist/study-information');
for(const [file,pattern,replacement] of [
 ['dist/index.html',/<div id="screen" aria-live="polite">[\s\S]*?<\/div>\s*<div class="workspace-actions">/,`<div id="screen" aria-live="polite">${introHtml}</div>\n      <div class="workspace-actions">`],
 ['dist/preview/index.html',/<div class="page-intro" data-study-introduction>[\s\S]*?<\/div>\s*<section class="page-intro">/,`<div class="page-intro" data-study-introduction>${introHtml}</div>\n    <section class="page-intro">`]
]){const source=fs.readFileSync(file,'utf8');if(!pattern.test(source))throw Error('Study introduction slot missing: '+file);fs.writeFileSync(file,source.replace(pattern,replacement));}
