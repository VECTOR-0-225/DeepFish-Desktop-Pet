using System;
using System.IO;
using System.Diagnostics;
using System.Windows.Forms;
class StartPet {
 [STAThread] static void Main(){
  string dir=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"runtime");
  try{
   Process.Start(new ProcessStartInfo(Path.Combine(dir,"electron.exe")){WorkingDirectory=dir,UseShellExecute=false});
  }catch(Exception ex){MessageBox.Show("请保持启动程序和 runtime 目录在一起。\n"+ex.Message,"大肥鱼桌宠");}
 }
}
