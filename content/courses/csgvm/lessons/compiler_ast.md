### 抽象语法树

> 语法分析把一串 token **嵌成树**：丢掉空格、分号、括号与优先级噪声，只留下「谁对谁做什么」。

![从 Token 序列嵌成 AST：sum = a + 10](images/compiler_ast.svg)
