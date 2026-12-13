# Package only the tutorial sources. Exclude local builds and WebView data.
param([Parameter(Mandatory)][string]$OutputPath)
$ErrorActionPreference = 'Stop'
$files = @('App.csproj','netwiv.conf.json','Program.cs','README.md','.gitignore','LICENSE-APACHE','NOTICE',
    'wwwroot/app.js','wwwroot/index.html','wwwroot/notes.css','wwwroot/preview.js',
    'wwwroot/preview.html','wwwroot/ridge.svg','wwwroot/netwiv-desktop.js',
    'wwwroot/netwiv-desktop/index.js','wwwroot/netwiv-desktop/desktop.js',
    'wwwroot/netwiv-desktop/extensions.js','wwwroot/netwiv-desktop/streams.js','wwwroot/netwiv-desktop/uploads.js')
$files = @($files | ForEach-Object { "Notes/$_" })
$files += @('README.md','.gitignore','package.json','package-lock.json','tsconfig.json','build.mjs',
    'react.jsx','vue.js','Editor.svelte','svelte.js','angular.ts','Editor.razor') |
    ForEach-Object { "NotesFrontends/$_" }
$archive = [IO.Compression.ZipFile]::Open($ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($OutputPath), 'Create')
try {
    foreach ($file in $files) {
        $entry = $archive.CreateEntry($file)
        $entry.LastWriteTime = [DateTimeOffset]::new(2000,1,1,0,0,0,[TimeSpan]::Zero)
        $target = $entry.Open()
        try {
            $source = [IO.File]::OpenRead((Join-Path $PSScriptRoot $file))
            try { $source.CopyTo($target) } finally { $source.Dispose() }
        } finally { $target.Dispose() }
    }
} finally { $archive.Dispose() }
