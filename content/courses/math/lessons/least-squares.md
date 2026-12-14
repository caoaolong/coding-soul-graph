# 最小二乘法

![左：散点、最小二乘拟合直线与竖直残差；右：损失函数 J(w) 的抛物线与极小点](images/least_squares.svg)

## 问题

给定数据 $(x_i,\,y_i)$，用直线 $\hat y_i = w x_i + b$ 拟合，取残差平方和最小的参数：

$$
\min_{w,\,b}\; J(w,b)
= \sum_{i=1}^{n}\left(y_i - w x_i - b\right)^{2}
$$

## 法方程

$$
\frac{\partial J}{\partial b} = -2\sum_{i=1}^{n}\left(y_i - w x_i - b\right) = 0,
\qquad
\frac{\partial J}{\partial w} = -2\sum_{i=1}^{n} x_i\left(y_i - w x_i - b\right) = 0
$$

$$
\begin{pmatrix}
n & \sum x_i \\[2pt]
\sum x_i & \sum x_i^{2}
\end{pmatrix}
\begin{pmatrix} b \\[2pt] w \end{pmatrix}
=
\begin{pmatrix}
\sum y_i \\[2pt]
\sum x_i y_i
\end{pmatrix}
$$

## 一元闭式解

$$
w = \frac{\sum (x_i - \bar x)(y_i - \bar y)}{\sum (x_i - \bar x)^{2}}
= \frac{\operatorname{Cov}(x,y)}{\operatorname{Var}(x)},
\qquad
b = \bar y - w\bar x
$$

## 矩阵形式

$$
A =
\begin{pmatrix}
1 & x_1 \\ \vdots & \vdots \\ 1 & x_n
\end{pmatrix},
\quad
\theta =
\begin{pmatrix} b \\ w \end{pmatrix}
\;\Longrightarrow\;
A^{\mathsf T}A\,\theta = A^{\mathsf T}y
$$

$$
\hat\theta = \left(A^{\mathsf T}A\right)^{-1} A^{\mathsf T}y
\quad\left(A^{\mathsf T}A \text{ 可逆时}\right)
$$

## 几何意义

最小二乘解是 $y$ 在 $A$ 列空间上的正交投影，残差与列空间垂直：

$$
A\hat\theta = P_{A}\,y,
\qquad
A^{\mathsf T}\left(y - A\hat\theta\right) = 0
$$

## 与高斯分布的关系

设 $y_i = w x_i + b + \varepsilon_i,\ \varepsilon_i \sim N(0,\sigma^{2})$，则似然为

$$
L(w,b) = \prod_{i=1}^{n}
\frac{1}{\sqrt{2\pi}\,\sigma}
e^{-\frac{(y_i - w x_i - b)^{2}}{2\sigma^{2}}}
$$

$$
-\log L(w,b)
= \frac{1}{2\sigma^{2}}\sum_{i=1}^{n}\left(y_i - w x_i - b\right)^{2} + \text{const}
$$

即**高斯噪声假设下的最大似然估计等价于最小二乘**。

## 岭回归

$$
\min_{\theta}\; \lVert A\theta - y\rVert_{2}^{2} + \lambda\lVert\theta\rVert_{2}^{2}
\;\Longrightarrow\;
\hat\theta = \left(A^{\mathsf T}A + \lambda I\right)^{-1} A^{\mathsf T}y
$$
