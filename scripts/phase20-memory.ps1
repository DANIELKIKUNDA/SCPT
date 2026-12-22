# Windows-only validation harness. This process and its descendants share a private commit limit.
$ErrorActionPreference = 'Stop'
Add-Type -TypeDefinition @'
using System;
using System.ComponentModel;
using System.Runtime.InteropServices;
public static class ScptTestBudget {
 [StructLayout(LayoutKind.Sequential)] public struct Limits {
   public long ProcessTime, JobTime;
   public uint Flags;
   public UIntPtr MinSet, MaxSet;
   public uint Active;
   public UIntPtr Affinity;
   public uint Priority, Scheduling;
   public ulong ReadOps, WriteOps, OtherOps, ReadBytes, WriteBytes, OtherBytes;
   public UIntPtr ProcessBytes, JobBytes, PeakProcess, PeakJob;
 }
 [DllImport("kernel32.dll",SetLastError=true)] static extern IntPtr CreateJobObject(IntPtr attributes, string name);
 [DllImport("kernel32.dll",SetLastError=true)] static extern bool SetInformationJobObject(IntPtr job,int type,ref Limits limits,uint length);
 [DllImport("kernel32.dll",SetLastError=true)] static extern bool QueryInformationJobObject(IntPtr job,int type,out Limits limits,uint length,IntPtr returned);
 [DllImport("kernel32.dll",SetLastError=true)] static extern bool AssignProcessToJobObject(IntPtr job,IntPtr process);
 [DllImport("kernel32.dll")] static extern IntPtr GetCurrentProcess();
 static IntPtr job;
 static uint size=(uint)Marshal.SizeOf(typeof(Limits));
 public static void Start(){
   if(IntPtr.Size!=8 || size!=144)throw new Exception("Expected 64-bit Windows");
   job=CreateJobObject(IntPtr.Zero,null);
   if(job==IntPtr.Zero)throw new Win32Exception(Marshal.GetLastWin32Error());
   var cap=new Limits { Flags=0x200, JobBytes=new UIntPtr(4294967296UL) };
   if(!SetInformationJobObject(job,9,ref cap,size))throw new Win32Exception(Marshal.GetLastWin32Error());
   if(!AssignProcessToJobObject(job,GetCurrentProcess()))throw new Win32Exception(Marshal.GetLastWin32Error());
 }
 public static void Measure(){
   Limits state;
   if(!QueryInformationJobObject(job,9,out state,size,IntPtr.Zero))throw new Win32Exception(Marshal.GetLastWin32Error());
   if((state.Flags & 0x200)==0 || state.JobBytes.ToUInt64()!=4294967296UL)throw new Exception("Missing limit");
   Console.WriteLine("SCPT_JOB_LIMIT_BYTES={0} PEAK_BYTES={1} PEAK_PROCESS_BYTES={2}",state.JobBytes.ToUInt64(),state.PeakJob.ToUInt64(),state.PeakProcess.ToUInt64());
 }
}
'@
[ScptTestBudget]::Start()
[ScptTestBudget]::Measure()
$env:SCPT_ECO_8GB = '1'
try {
  node scripts/phase16-electron-e2e.cjs dist/phase16/cours dist/phase16/proof
  if ($LASTEXITCODE) { throw "Electron test failed under the Windows job limit" }
} finally {
  [ScptTestBudget]::Measure()
}
