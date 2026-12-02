# 文件读写

用上下文管理器安全地读写文本文件。

```python
from pathlib import Path

path = Path("notes.txt")
path.write_text("hello\n", encoding="utf-8")
print(path.read_text(encoding="utf-8"))
```

掌握编码与路径处理后，就可以做简单的数据流水线了。
