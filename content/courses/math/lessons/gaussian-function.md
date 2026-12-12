# 高斯函数

![高斯函数：峰位 b、峰高 a、拐点 b±c；虚线为 c 更大、a 更小的一组参数](images/gaussian_function.svg)

## 定义

$$
f(x) = a\,e^{-\frac{(x-b)^{2}}{2c^{2}}},
\qquad a>0,\ c\neq 0
$$

## 参数含义

$$
f(b) = a,
\qquad
f(b\pm c) = a\,e^{-1/2} \approx 0.6065\,a,
\qquad
f''(b\pm c) = 0
$$

$$
\mathrm{FWHM} = 2c\sqrt{2\ln 2} \approx 2.3548\,c
$$

## 导数

$$
f'(x) = -\frac{x-b}{c^{2}}\,f(x),
\qquad
f''(x) = \frac{(x-b)^{2}-c^{2}}{c^{4}}\,f(x)
$$

## 曲线下面积

$$
\int_{-\infty}^{+\infty} a\,e^{-\frac{(x-b)^{2}}{2c^{2}}}\,\mathrm{d}x
= a\,c\,\sqrt{2\pi}
$$

## 高斯积分

$$
\int_{-\infty}^{+\infty} e^{-t^{2}}\,\mathrm{d}t = \sqrt{\pi}
$$

## 与正态分布的关系

$$
a = \frac{1}{\sigma\sqrt{2\pi}},\quad b = \mu,\quad c = \sigma
\quad\Longrightarrow\quad
\int_{-\infty}^{+\infty} f(x)\,\mathrm{d}x = 1
$$

## 相乘仍是高斯函数

$$
e^{-\frac{(x-\mu_{1})^{2}}{2\sigma_{1}^{2}}}
\cdot
e^{-\frac{(x-\mu_{2})^{2}}{2\sigma_{2}^{2}}}
\;\propto\;
e^{-\frac{(x-\mu)^{2}}{2\sigma^{2}}},
\qquad
\frac{1}{\sigma^{2}} = \frac{1}{\sigma_{1}^{2}} + \frac{1}{\sigma_{2}^{2}}
$$

## 傅里叶变换仍是高斯函数

$$
\mathcal{F}\!\left[e^{-\frac{x^{2}}{2}}\right](\xi)
= \int_{-\infty}^{+\infty} e^{-\frac{x^{2}}{2}} e^{-i\xi x}\,\mathrm{d}x
= \sqrt{2\pi}\;e^{-\frac{\xi^{2}}{2}}
$$
