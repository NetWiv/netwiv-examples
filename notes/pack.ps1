# Package only the tutorial sources. Exclude local builds and WebView data.
param([Parameter(Mandatory)][string]$OutputPath)
$ErrorActionPreference = 'Stop'
$files = @('App.csproj','netwiv.conf.json','README.md',
    'wwwroot/app.js','wwwroot/index.html','wwwroot/notes.css','wwwroot/preview.js',
    'wwwroot/preview.html','wwwroot/ridge.svg','wwwroot/netwiv-desktop.js',
    'wwwroot/netwiv-desktop/index.js','wwwroot/netwiv-desktop/desktop.js',
    'wwwroot/netwiv-desktop/extensions.js','wwwroot/netwiv-desktop/streams.js','wwwroot/netwiv-desktop/uploads.js')
$files = @($files | ForEach-Object { "vanilla/$_" })
$files += @('README.md','.gitignore','package.json','package-lock.json','tsconfig.json','build.mjs',
    'react/Editor.jsx','vue/Editor.js','svelte/Editor.svelte','svelte/svelte.js','angular/angular.ts','blazor/Editor.razor',
    'shared/Program.cs','shared/LICENSE-APACHE','shared/NOTICE','pack.ps1')
$archive = [IO.Compression.ZipFile]::Open($ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($OutputPath), 'Create')
try {
    foreach ($file in $files) {
        $entry = $archive.CreateEntry("notes/$file")
        $entry.LastWriteTime = [DateTimeOffset]::new(2000,1,1,0,0,0,[TimeSpan]::Zero)
        $target = $entry.Open()
        try {
            $source = [IO.File]::OpenRead((Join-Path $PSScriptRoot $file))
            try { $source.CopyTo($target) } finally { $source.Dispose() }
        } finally { $target.Dispose() }
    }
} finally { $archive.Dispose() }
