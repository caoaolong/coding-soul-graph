# 偏导数

![等高线与偏导：固定 y 沿 x 方向得 ∂f/∂x，固定 x 沿 y 方向得 ∂f/∂y，合成梯度 ∇f 垂直于等高线](images/partial_derivative.svg)

## 定义

$$
\frac{\partial f}{\partial x}(x_0, y_0)
= \lim_{\Delta x \to 0} \frac{f(x_0 + \Delta x,\, y_0) - f(x_0,\, y_0)}{\Delta x}
$$

$$
\frac{\partial f}{\partial y}(x_0, y_0)
= \lim_{\Delta y \to 0} \frac{f(x_0,\, y_0 + \Delta y) - f(x_0,\, y_0)}{\Delta y}
$$

## 计算：其余变量当常数

$$
f(x,y) = x^{2}y + e^{xy}
\;\Longrightarrow\;
\frac{\partial f}{\partial x} = 2xy + y e^{xy},
\quad
\frac{\partial f}{\partial y} = x^{2} + x e^{xy}
$$

## 梯度

$$
\nabla f = \left(\frac{\partial f}{\partial x},\ \frac{\partial f}{\partial y}\right),
\qquad
\nabla f \perp \{\,f(x,y) = c\,\}
$$

梯度指向函数增长最快的方向，其长度是方向导数的最大值：

$$
\max_{\lVert \vec{u} \rVert = 1} D_{\vec{u}} f = \lVert \nabla f \rVert
$$

## 全微分与链式法则

$$
\mathrm{d}f = \frac{\partial f}{\partial x}\,\mathrm{d}x + \frac{\partial f}{\partial y}\,\mathrm{d}y
$$

$$
z = f\big(x(t),\, y(t)\big)
\;\Longrightarrow\;
\frac{\mathrm{d}z}{\mathrm{d}t}
= \frac{\partial f}{\partial x}\frac{\mathrm{d}x}{\mathrm{d}t}
+ \frac{\partial f}{\partial y}\frac{\mathrm{d}y}{\mathrm{d}t}
$$

## 高阶偏导

$$
\frac{\partial^{2} f}{\partial x\,\partial y}
= \frac{\partial^{2} f}{\partial y\,\partial x}
\qquad (\text{二阶偏导连续时})
$$
