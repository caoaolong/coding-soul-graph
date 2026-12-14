# 导数

![割线经过 P、Q 两点，Δx→0 时割线趋于切线，切线斜率即 f′(x₀)](images/derivative.svg)

## 定义

$$
f'(x_0) = \lim_{\Delta x \to 0} \frac{f(x_0 + \Delta x) - f(x_0)}{\Delta x}
= \lim_{\Delta x \to 0} \frac{\Delta y}{\Delta x}
$$

## 几何意义

$$
k_{\text{切线}} = f'(x_0),
\qquad
f(x) \approx f(x_0) + f'(x_0)\,(x - x_0)
$$

## 求导法则

$$
(u \pm v)' = u' \pm v',
\qquad
(uv)' = u'v + uv',
\qquad
\left(\frac{u}{v}\right)' = \frac{u'v - uv'}{v^{2}}
$$

$$
\big(f(g(x))\big)' = f'(g(x)) \cdot g'(x)
$$

## 基本导数

$$
(x^{n})' = n x^{n-1},
\quad
(e^{x})' = e^{x},
\quad
(\ln x)' = \frac{1}{x},
\quad
(\sin x)' = \cos x
$$

## 高阶导数与泰勒展开

$$
f''(x) = \left(f'(x)\right)',
\qquad
f(x_0 + h) = \sum_{k=0}^{n} \frac{f^{(k)}(x_0)}{k!}\,h^{k} + o(h^{n})
$$

## 极值判据

$$
f'(x_0) = 0,\ f''(x_0) > 0 \;\Rightarrow\; \text{极小值}
\qquad
f'(x_0) = 0,\ f''(x_0) < 0 \;\Rightarrow\; \text{极大值}
$$
