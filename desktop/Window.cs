using System;
using System.IO;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
[assembly:System.Reflection.AssemblyVersion("2.0.0.0")]
[assembly:System.Reflection.AssemblyFileVersion("2.9.0.0")]
[assembly:System.Reflection.AssemblyInformationalVersion("2.9.0")]
class Window:Form{
 [System.Runtime.InteropServices.DllImport("user32.dll")] static extern bool SetProcessDPIAware();
 [STAThread] static void Main(){SetProcessDPIAware();Application.EnableVisualStyles();Application.Run(new Window());}
 WebView2 web=new WebView2();
 Window(){Text="Вычислительная математика";Icon=System.Drawing.Icon.ExtractAssociatedIcon(Application.ExecutablePath);Width=1320;Height=890;WindowState=FormWindowState.Maximized;web.Dock=DockStyle.Fill;Controls.Add(web);Shown+=Start;}
 async void Start(object s,EventArgs e){
 try{
 var env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"VychMatProfile"),null);
 await web.EnsureCoreWebView2Async(env);
 var core=web.CoreWebView2;
 core.SetVirtualHostNameToFolderMapping("course.example",Path.Combine(Application.StartupPath,"app"),CoreWebView2HostResourceAccessKind.DenyCors);
 core.NavigationStarting+=(o,a)=>{if(!a.Uri.StartsWith("https://course.example/")&&!a.Uri.StartsWith("blob:https://course.example/"))a.Cancel=true;};
 core.Navigate("https://course.example/index.html");
 }catch(Exception ex){MessageBox.Show("Проверьте установку Microsoft Edge WebView2 Runtime.\n"+ex.Message,Text);Close();}
 }
}
