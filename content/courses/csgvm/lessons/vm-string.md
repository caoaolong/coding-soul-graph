### 字符串

> 字符串对象只有一条来源：`ldc` 碰到常量池 tag `8`。文本不复制，直接指向该类 Utf8 字节；相同内容在整个堆上只留一份。

#### 对象上用到的字段

```c
uint16_t cp_index;   /* 产生这次 intern 的常量池下标 */
const char *text;    /* 指向 CpEntry 的 Utf8，不以类为界 */
```

`intern_string`：

1. 常量池项必须是 tag `8`（String），`name_index` 指向 Utf8
2. 线性扫描已有 `OBJ_STRING`，`strcmp(text)` 相同则返回旧句柄
3. 否则 `heap_alloc(OBJ_STRING)`，记下 `cp_index` 和 `text`

按文本而不是「类 + 常量池下标」去重：两个类各自的 `"hello"` 会落进同一个堆对象，避免下标碰巧相同却不是同一句字符串。

`println` 的 String 重载通过 `value_as_string` 取出 `text`。`null` 引用打印字面量 `null`，空 Utf8 打印空行。没有 `String` 的实例方法，也不能 `new String`。
