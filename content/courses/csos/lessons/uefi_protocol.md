### UEFI Protocol

> 由一个 128-bit GUID 命名、以 C 结构体（interface）承载函数指针与数据的接口契约；它被安装到 EFI_HANDLE 上并登记进 handle database，供独立编译的模块（驱动/App）以“生产—消费”方式互相调用，是 UEFI 的主要扩展机制。

```cpp
typedef struct {
  UINT64        Revision;
  EFI_BLOCK_IO_MEDIA *Media;
  EFI_BLOCK_RESET     Reset;
  EFI_BLOCK_READ      ReadBlocks;   // 函数指针
  EFI_BLOCK_WRITE     WriteBlocks;  // 函数指针
  EFI_BLOCK_FLUSH     FlushBlocks;
} EFI_BLOCK_IO_PROTOCOL;
```

#### 获取方式

| 方式 | 输入 | 输出 | 典型用途 |
|---|---|---|---|
| `HandleProtocol` | `Handle`、`GUID` | Interface | 老代码快速查询某 Handle 是否支持某 Protocol |
| `OpenProtocol` | `Handle`、`GUID`、`AgentHandle`、`Attr` | Interface | **官方推荐**，驱动/新 App 标准做法 |
| `LocateProtocol` | `GUID` | 第一个匹配 Interface | 获取系统单例 Protocol（如 GOP） |
| `LocateHandleBuffer` | `GUID` | Handle 数组 | 枚举所有支持该 Protocol 的设备 |
| `LocateHandle` | `GUID`、预分配缓冲 | Handle 数组 | `LocateHandleBuffer` 的手动缓冲版 |
| `LocateDevicePath` | `GUID`、`DevicePath` | 最近匹配的 Handle | 从设备路径反查 Handle |
| `ProtocolsPerHandle` | `Handle` | 该 Handle 上所有 Protocol GUID | 调试/枚举某设备支持的所有 Protocol |
| `RegisterProtocolNotify` | `GUID`、`Event` | Registration Key | 监听某 Protocol 被安装的事件 |