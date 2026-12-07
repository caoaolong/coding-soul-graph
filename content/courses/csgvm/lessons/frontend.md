### 编译器：以 AST 为中心的多趟流水线

> Lexer / Parser 产出无损的 JCTree；Enter / Attr / Flow / Lower 多趟遍历同一棵 AST，再由 Gen + ClassWriter 写出 class 文件。

![javac 前端多趟流水线](images/arch-javac.svg)

- AST 保真源码；Lower 之后才是面向生成的 IR
- 语言服务读 AST，后端读 IR
- 对照 csgvm：Parser 直出 IR，独立 AST 与多趟 pass 是还原路线要补的第一层

