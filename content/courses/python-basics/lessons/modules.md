# 模块与包

把相关函数放进模块，再组成包，便于维护与复用。

## 常用写法

```python
import math
from pathlib import Path

print(math.sqrt(16))
print(Path.cwd())
```

理解 `import` 搜索路径后，项目结构会清晰很多。
