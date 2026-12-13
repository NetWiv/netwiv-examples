import { transformAsync } from '@babel/core';
import linker from '@angular/compiler-cli/linker/babel';
import { build } from 'esbuild';
import { compile } from 'svelte/compiler';
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const read = path => readFileSync(path,'utf8');
for (const ui of ['react','vue','svelte','angular','blazor']) {
  const root='generated/'+ui;
  const web=root+'/wwwroot';
  mkdirSync(root,{recursive:true});
  cpSync('vanilla/wwwroot', web, {recursive:true});
  for(const file of ['NOTICE','LICENSE-APACHE']) cpSync('shared/'+file,root+'/'+file);
  cpSync('vanilla/netwiv.conf.json',root+'/netwiv.conf.json');
  let project=read('vanilla/App.csproj').replace('../../../../NetWiv','../../../../../NetWiv').replace('../shared/Program.cs','../../shared/Program.cs');
  let html=read(web+'/index.html')
    .replace(/<section id="editor"[^]*?<\/section>/,'<section id="editor" hidden></section>')
    .replace('src="app.js"','src="mount.js"');
  const razor=ui==='blazor';
  if(razor) {
    cpSync('blazor/Editor.razor',root+'/Editor.razor');
    project=project.replace('Microsoft.NET.Sdk"','Microsoft.NET.Sdk.Razor"')
      .replace('</Project>',`  <PropertyGroup><DefineConstants>$(DefineConstants);NOTES_RAZOR</DefineConstants></PropertyGroup>
  <ItemGroup><ProjectReference Include="$(NETWIV_REPO)/src/NetWiv.Desktop.Blazor/NetWiv.Desktop.Blazor.csproj" /></ItemGroup>
  <Import Project="$(NETWIV_REPO)/src/NetWiv.Desktop.Blazor/buildTransitive/NetWiv.Desktop.Blazor.targets" />
</Project>`);
    html=html.replace('<head>','<head><base href="/"><script type="module" src="/_netwiv/blazor.js"></script>');
  } else {
    await build({
      entryPoints:[{react:'react/Editor.jsx',vue:'vue/Editor.js',angular:'generated/compiler/angular.js',svelte:'svelte/svelte.js'}[ui]],
      bundle:true,format:'esm',minify:true,outfile:web+'/editor.js',
      define:{'process.env.NODE_ENV':'"production"',ngDevMode:'false',__VUE_OPTIONS_API__:'true',__VUE_PROD_DEVTOOLS__:'false',__VUE_PROD_HYDRATION_MISMATCH_DETAILS__:'false'},
      plugins:[{name:'angular-linker',setup(builder){
        builder.onLoad({filter:/@angular[\\/].*\.mjs$/},async ({path})=>{
          const source=read(path);
          if(!source.includes('ɵɵngDeclare')) return;
          const result=await transformAsync(source,{filename:path,plugins:[[linker,{linkerJitMode:false}]],configFile:false,babelrc:false});
          return {contents:result.code};
        });
      }},{name:'svelte',setup(builder){
        builder.onLoad({filter:/\.svelte$/},({path})=>({contents:compile(read(path),{filename:path}).js.code}));
      }}]
    });
  }
  writeFileSync(root+'/App.csproj',project);
  writeFileSync(web+'/index.html',html);
  writeFileSync(web+'/mount.js',(razor?'':"await import('./editor.js');\n")+`
if (!document.getElementById('body')) {
  await new Promise(resolve => {
    const observer = new MutationObserver(() => {
      if (document.getElementById('body')) { observer.disconnect(); resolve(); }
    });
    observer.observe(document.getElementById('editor'), {childList:true, subtree:true});
  });
}
await import('./app.js');
document.querySelector('.focus-label').textContent = document.documentElement.lang === 'ko' ? '집중 모드' : 'Focus';
`);
  writeFileSync(web+'/notes.css', read(web+'/notes.css')+`
#editor button { align-self:end; color:var(--accent); margin:.25rem }
body:has(#editor button[aria-pressed=true]) :is(aside,.cover) { display:none }
#editor button[aria-pressed=true] { background:var(--active) }
`);
}
