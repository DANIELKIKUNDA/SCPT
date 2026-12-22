# Windows-only. Locks physical memory so that only TargetGiB of the machine remains usable.
# Locked pages cannot be paged out or compressed: the pressure on the application is real.
param([Parameter(Mandatory)][int]$TargetGiB, [Parameter(Mandatory)][string]$Ready)
$ErrorActionPreference = 'Stop'
Add-Type -TypeDefinition @'
using System;
using System.ComponentModel;
using System.Runtime.InteropServices;
public static class ScptBallast {
 [DllImport("ntdll.dll")] static extern int RtlAdjustPrivilege(int privilege,bool enable,bool thread,out bool previous);
 [DllImport("kernel32.dll")] static extern IntPtr GetCurrentProcess();
 [DllImport("kernel32.dll",SetLastError=true)] static extern bool SetProcessWorkingSetSizeEx(IntPtr process,UIntPtr min,UIntPtr max,uint flags);
 [DllImport("kernel32.dll",SetLastError=true)] static extern IntPtr VirtualAlloc(IntPtr address,UIntPtr size,uint type,uint protect);
 [DllImport("kernel32.dll",SetLastError=true)] static extern bool VirtualLock(IntPtr address,UIntPtr size);
 static Win32Exception Last(string step){return new Win32Exception(Marshal.GetLastWin32Error(),step+" "+Marshal.GetLastWin32Error());}
 public static void Hold(long mib){
   bool previous;
   RtlAdjustPrivilege(14,true,false,out previous);
   RtlAdjustPrivilege(5,true,false,out previous);
   ulong bytes=(ulong)mib<<20;
   if(!SetProcessWorkingSetSizeEx(GetCurrentProcess(),new UIntPtr(bytes+(256UL<<20)),new UIntPtr(bytes+(512UL<<20)),1))throw Last("working set");
   for(long done=0;done<mib;done+=128){
     var size=new UIntPtr((ulong)Math.Min(128,mib-done)<<20);
     var block=VirtualAlloc(IntPtr.Zero,size,0x3000,4);
     if(block==IntPtr.Zero)throw Last("allocate");
     if(!VirtualLock(block,size))throw Last("lock");
   }
 }
}
'@
$total = [math]::Floor((Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory / 1MB)
$hold = $total - 1024 * $TargetGiB
if ($hold -le 0) { throw "Machine too small: $total MiB" }
[ScptBallast]::Hold($hold)
Set-Content -Path $Ready -Value "TOTAL_MIB=$total LOCKED_MIB=$hold USABLE_MIB=$($total - $hold)"
Start-Sleep -Seconds 18000
