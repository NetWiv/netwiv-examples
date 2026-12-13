#if NOTES_RAZOR
using Microsoft.Extensions.DependencyInjection;
using NetWiv.Desktop.Blazor;
#endif
using NetWiv.Desktop;
using NetWiv.Desktop.Assets;
using NetWiv.Desktop.Bindings;
using NetWiv.Desktop.Extensions;
using NetWiv.Desktop.Services;
#if NETWIV_WINDOWS
using NetWiv.Desktop.Windows;
#elif NETWIV_LINUX
using NetWiv.Desktop.Linux;
#elif NETWIV_MACOS
using NetWiv.Desktop.MacOS;
#endif

internal static class Program
{
    [STAThread]
    static void Main(string[] args)
    {
        int stage = args.Length == 0 ? 7 : int.Parse(args[0]);
        if (stage is < 1 or > 7) throw new ArgumentOutOfRangeException(nameof(stage));
        string language = args.ElementAtOrDefault(1) ?? System.Globalization.CultureInfo.CurrentUICulture.TwoLetterISOLanguageName;
        bool demo = args.Contains("--demo");
        Notes.Settings = $"{stage},{(language == "ko" ? "ko" : "en")},{(demo ? "demo" : "user")}";
        Notes.Folder = demo ? Directory.CreateTempSubdirectory("notes-").FullName :
            Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "NetWivNotes");
        Directory.CreateDirectory(Notes.Folder);
        var root = AppContext.BaseDirectory;
#if NETWIV_WINDOWS
        var backend = new WindowsDesktopBackend();
#elif NETWIV_LINUX
        var backend = new LinuxDesktopBackend();
#elif NETWIV_MACOS
        var backend = new MacOSDesktopBackend();
        if (Path.Exists(Path.Combine(root, "../Info.plist"))) root = Path.Combine(root, "../Resources");
#endif
        var assets = AssetBundle.FromDirectory(Path.Combine(root, "wwwroot")
#if NOTES_RAZOR
            , new AssetBundleOptions { ContentSecurityPolicy = "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'" }
#endif
        );
        Notes.View = new WebViewOptions { LocalPath = "index.html", ResourceHandler = assets.HandleAsync,
            ProfileDirectory = demo ? null : Path.Combine(Notes.Folder, "profile") };
        var builder = DesktopApplication.CreateBuilder(backend);
        NetWiv.Desktop.Generated.DesktopEndpoints.Register(builder.Endpoints);
        void Grant(params string[] ids)
        {
            foreach (var id in ids) builder.Permissions.AllowLocal(id);
        }
        Grant("notes.settings", "greet");
        if (stage is >= 2 and < 7) Grant("note.load", "note.save");
        if (stage >= 4) Grant("jobs.run");
        if (stage >= 5) Grant("notes.preview", "notes.readPreview");
        if (stage >= 6)
        {
            var bindings = new DesktopGuestBindings(new DesktopBindingOptions {
                ApplicationName = "NetWiv Notes",
#if NETWIV_WINDOWS
                CreateServices = d => new WindowsDesktopServices(d)
#elif NETWIV_LINUX
                CreateServices = d => new LinuxDesktopServices(d)
#elif NETWIV_MACOS
                CreateServices = d => new MacDesktopServices(d)
#endif
            });
            bindings.Register(builder.Endpoints);
            builder.Lifecycles.Add(bindings);
            Grant("desktop.tray.create", "desktop.tray.menuEvents", "desktop.window.visible",
                "desktop.window.focus", "desktop.app.exit", "desktop.resource.close");
        }
        var scope = stage == 7 ? new ScopedFileSystem(Notes.Folder, FilePermissions.Read | FilePermissions.Write) : null;
        if (scope != null)
        {
            var registry = new DesktopPluginRegistry();
            registry.Add(new SqlitePlugin("notesdb", t => SqliteDatabase.OpenAsync(scope, "notes.db", cancellation: t), writable: true));
            registry.Install(builder);
            Grant("notesdb.execute", "notesdb.query");
        }
#if NOTES_RAZOR
        var services = new ServiceCollection().AddNetWivDesktopBlazor().BuildServiceProvider();
        var host = new BlazorDesktopHost(builder, services);
#endif
        try
        {
            using var app = builder.Build();
            app.Run(async session =>
            {
                Notes.Session = session;
                var window = new WindowOptions { Title = "NetWiv Notes", Width = 1060, Height = 720 };
#if NOTES_RAZOR
                var options = new BlazorWindowOptions(assets);
                options.AddRoot<NotesUI.Editor>("#editor");
                await host.CreateWindowAsync(session, window, options);
#else
                await session.CreateWindowAsync(window, Notes.View);
#endif
            });
        }
        finally
        {
#if NOTES_RAZOR
            try { host.DisposeAsync().AsTask().GetAwaiter().GetResult(); }
            finally { services.DisposeAsync().AsTask().GetAwaiter().GetResult(); }
#endif
            scope?.Dispose();
            if (demo) Directory.Delete(Notes.Folder, true);
        }
    }
}

internal static class Notes
{
    internal static DesktopSession Session = null!;
    internal static WebViewOptions View = null!;
    internal static string Folder = "", Settings = "";
    private static string preview = "";
    private static string NotePath => Path.Combine(Folder, "note.txt");

    [DesktopEndpoint("notes.settings")]
    public static string GetSettings(string _) => Settings;

    [DesktopEndpoint("greet")]
    public static string Greet(string name) => "Hello, " + (string.IsNullOrWhiteSpace(name) ? "World" : name.Trim()) + "!";

    [DesktopEndpoint("note.load")]
    public static Task<string> Load(string _, CancellationToken token) =>
        File.Exists(NotePath) ? File.ReadAllTextAsync(NotePath, token) : Task.FromResult("");

    [DesktopEndpoint("note.save")]
    public static async Task<int> Save(string text, CancellationToken token)
    {
        if (text.Length > 16000) throw new ArgumentException("Note too long.");
        await File.WriteAllTextAsync(NotePath, text, token);
        return text.Length;
    }

    [DesktopEndpoint("jobs.run")]
    public static async IAsyncEnumerable<int> Import(int count,
        [System.Runtime.CompilerServices.EnumeratorCancellation] CancellationToken token)
    {
        if (count is < 1 or > 20) throw new ArgumentOutOfRangeException(nameof(count));
        for (int i = 1; i <= count; i++)
        {
            await Task.Delay(350, token);
            yield return i;
        }
    }

    [DesktopEndpoint("notes.preview")]
    public static async Task<bool> Preview(string text)
    {
        if (text.Length > 16100) throw new ArgumentException("Note too long.");
        if (Session.TryGetWindow("preview", out var old)) await old.CloseAsync();
        preview = text;
        await Session.CreateWindowAsync(new WindowOptions { Id = "preview", Title = "NetWiv Notes · Preview", Width = 600, Height = 620 },
            View with { LocalPath = "preview.html" });
        return true;
    }

    [DesktopEndpoint("notes.readPreview")]
    public static string ReadPreview(string _) => preview;
}
