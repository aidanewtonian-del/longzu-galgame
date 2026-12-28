using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Runtime.CompilerServices;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: AssemblyTitle("龙族galgame")]
[assembly: AssemblyDescription("潮声未晚 · 离线视觉小说")]
[assembly: AssemblyProduct("龙族galgame")]
[assembly: AssemblyVersion("1.0.0.0")]
[assembly: AssemblyFileVersion("1.0.5.0")]

internal static class Tide
{
    public const string Name = "潮声未晚";
    public static readonly string BaseDir = AppDomain.CurrentDomain.BaseDirectory;
    public static readonly string RuntimeDir = Path.Combine(BaseDir,"runtime");
    public static readonly string GameDir = Path.Combine(BaseDir,"game");
    public static readonly string Index = Path.Combine(GameDir,"index.html");
    public static readonly string DataDir = Path.Combine(BaseDir, "玩家数据");
    public static readonly string UserDir = Path.Combine(DataDir, "WebView2");

    [STAThread]
    private static void Main()
    {
        AppDomain.CurrentDomain.AssemblyResolve += delegate(object sender, ResolveEventArgs e) {
            string name = new AssemblyName(e.Name).Name;
            if (name != "Microsoft.Web.WebView2.Core" && name != "Microsoft.Web.WebView2.WinForms") return null;
            string file = Path.Combine(RuntimeDir,name + ".dll");
            return File.Exists(file) ? Assembly.LoadFrom(file) : null;
        };
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        try {
            if (!File.Exists(Index)) throw new FileNotFoundException("没有找到 game\\index.html，请先把完整游戏解压到同一个文件夹。");
            ShowGame();
        } catch (Exception e) { Report(e); }
    }

    [MethodImpl(MethodImplOptions.NoInlining)]
    private static void ShowGame()
    {
        CoreWebView2Environment.SetLoaderDllFolderPath(RuntimeDir);
        using (var game = new GameWindow()) Application.Run(game);
    }

    public static void Report(Exception error)
    {
#if PROBE
        File.WriteAllText(Path.Combine(BaseDir,"error.log"),error.ToString());
        Environment.ExitCode = 1;
#else
        try {
            if (File.Exists(Index)) {
                string edge = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86),
                    "Microsoft", "Edge", "Application", "msedge.exe");
                if (File.Exists(edge)) {
                    string profile=Path.Combine(DataDir, "Edge");
                    Directory.CreateDirectory(profile);
                    Process.Start(new ProcessStartInfo(edge,"--no-first-run --user-data-dir=\"" + profile + "\" --app=\"" + new Uri(Index).AbsoluteUri + "\""));
                } else {
                    Process.Start(new ProcessStartInfo(Index){UseShellExecute=true});
                }
                return;
            }
        } catch { }
        MessageBox.Show("游戏没有启动。请检查游戏目录是否完整。\n\n" + error.Message, Name,
            MessageBoxButtons.OK,MessageBoxIcon.Warning);
#endif
    }
}

internal sealed class GameWindow : Form
{
    private const string Domain="tide.example";
    private const string Home="https://" + Domain + "/";
    private WebView2 game;
    private Rectangle previous;
    private FormWindowState oldMode;
    private bool isFull;

    public GameWindow()
    {
        Text=Tide.Name;
        BackColor=Color.FromArgb(15,38,57);
        AutoScaleMode=AutoScaleMode.None;
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        var screen = Screen.FromPoint(Cursor.Position).WorkingArea;
        int unit=Math.Max(1, (int)Math.Floor(.88*Math.Min(screen.Width/16.0,screen.Height/9.0)));
        ClientSize=new Size(16*unit,9*unit);
        MinimumSize=new Size(Math.Min(768,Width),Math.Min(432,Height));
        StartPosition=FormStartPosition.Manual;
        Location=new Point(screen.Left+(screen.Width-Width)/2,screen.Top+(screen.Height-Height)/2);
#if PROBE
        Opacity=0;
        ShowInTaskbar=false;
#endif
        game = new WebView2 {
            Dock=DockStyle.Fill,
            DefaultBackgroundColor=BackColor,
            AllowExternalDrop=false
        };
        Controls.Add(game);
        Shown+=Open;
    }

#if PROBE
    protected override bool ShowWithoutActivation { get { return true; } }
#endif

    private async void Open(object sender,EventArgs args)
    {
        try {
            var env=await CoreWebView2Environment.CreateAsync(null,Tide.UserDir);
            if (IsDisposed || Disposing) return;
            await game.EnsureCoreWebView2Async(env);
            if (IsDisposed || Disposing) return;
            var web=game.CoreWebView2;
            web.SetVirtualHostNameToFolderMapping(Domain,Tide.GameDir,CoreWebView2HostResourceAccessKind.Deny);
            web.Settings.AreDefaultContextMenusEnabled=false;
            web.Settings.AreDevToolsEnabled=false;
            web.Settings.IsStatusBarEnabled=false;
            web.Settings.IsZoomControlEnabled=false;
            web.Settings.IsPinchZoomEnabled=false;
            web.Settings.IsGeneralAutofillEnabled=false;
            web.Settings.IsPasswordAutosaveEnabled=false;
            web.Settings.AreBrowserAcceleratorKeysEnabled=false;
            web.Settings.IsSwipeNavigationEnabled=false;
            web.Settings.AreHostObjectsAllowed=false;
            web.NewWindowRequested+=delegate(object s,CoreWebView2NewWindowRequestedEventArgs e){ e.Handled=true; };
            web.NavigationStarting+=delegate(object s,CoreWebView2NavigationStartingEventArgs e){
                if (!e.Uri.StartsWith(Home,StringComparison.OrdinalIgnoreCase)) e.Cancel=true;
            };
            web.PermissionRequested+=delegate(object s,CoreWebView2PermissionRequestedEventArgs e){
                e.State=CoreWebView2PermissionState.Deny;
            };
            web.AddWebResourceRequestedFilter("http*://*/*",CoreWebView2WebResourceContext.All,
                CoreWebView2WebResourceRequestSourceKinds.All);
            web.WebResourceRequested+=delegate(object s,CoreWebView2WebResourceRequestedEventArgs e){
                if (!e.Request.Uri.StartsWith(Home,StringComparison.OrdinalIgnoreCase)) {
                    e.Response=env.CreateWebResourceResponse(null,403,"Offline","Content-Type: text/plain");
                }
            };
            web.ContainsFullScreenElementChanged+=delegate {
                FullScreen(web.ContainsFullScreenElement);
            };
            web.WindowCloseRequested+=delegate { BeginInvoke(new Action(Close)); };
            web.WebMessageReceived+=delegate(object s,CoreWebView2WebMessageReceivedEventArgs e) {
                if (e.Source.StartsWith(Home,StringComparison.OrdinalIgnoreCase) && e.WebMessageAsJson=="\"quit\"")
                    BeginInvoke(new Action(Close));
            };
#if PROBE
            web.NavigationCompleted+=async delegate(object s,CoreWebView2NavigationCompletedEventArgs e){
                try {
                    if (!e.IsSuccess) throw new Exception(e.WebErrorStatus.ToString());
                    await System.Threading.Tasks.Task.Delay(2500);
                    var result=await web.ExecuteScriptAsync("JSON.stringify({url:location.href, title:document.title, test:window.probe, text:document.body.innerText.slice(0,400),res:performance.getEntriesByType('resource').map(x=>x.name),fullscreen:document.fullscreenEnabled})");
                    File.WriteAllText(Path.Combine(Tide.BaseDir,"probe.log"),result);
                    var before=Bounds;
                    FullScreen(true);
                    if (Bounds != Screen.FromControl(this).Bounds) throw new Exception("Wrong fullscreen bounds: "+Bounds);
                    FullScreen(false);
                    if (before != Bounds) throw new Exception("Restored bounds: "+Bounds+" expected "+before);
                    using (var f=File.Create(Path.Combine(Tide.BaseDir,"probe.png")))
                        await web.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,f);
                } catch (Exception ex) { Tide.Report(ex); }
                Close();
            };
#endif
            web.Navigate(Home+"index.html");
#if !PROBE
            game.Focus();
#endif
        } catch (Exception e) {
            if (IsDisposed || Disposing) return;
            Tide.Report(e);
            Close();
        }
    }

    private void FullScreen(bool full)
    {
        if (isFull==full) return;
        if (full) {
            oldMode=WindowState;
            var display=Screen.FromControl(this).Bounds;
            previous=oldMode==FormWindowState.Normal ? Bounds : RestoreBounds;
            WindowState=FormWindowState.Normal;
            FormBorderStyle=FormBorderStyle.None;
            Bounds=display;
        } else {
            FormBorderStyle=FormBorderStyle.Sizable;
            Bounds=previous;
            WindowState=oldMode;
        }
        isFull=full;
    }
}
