# 高斯分布

![正态分布概率密度曲线：μ 与 σ 的作用、68–95–99.7 规则](images/gaussian_curve.svg)

## 概率密度函数

$$
f(x) = \frac{1}{\sigma\sqrt{2\pi}}\,
\exp\!\left(-\frac{(x-\mu)^{2}}{2\sigma^{2}}\right),
\qquad x \in (-\infty, +\infty)
$$

## 标准正态分布

$$
\varphi(x) = \frac{1}{\sqrt{2\pi}}\,e^{-x^{2}/2},
\qquad Z = \frac{X-\mu}{\sigma} \sim N(0,1)
$$

## 数字特征

$$
\mathbb{E}[X] = \mu,
\qquad
\operatorname{Var}(X) = \sigma^{2}
$$

## 3σ 规则

$$
P(\lvert X-\mu\rvert \le \sigma) \approx 0.6827
$$

$$
P(\lvert X-\mu\rvert \le 2\sigma) \approx 0.9545
$$

$$
P(\lvert X-\mu\rvert \le 3\sigma) \approx 0.9973
$$

## 可加性

$$
X \sim N(\mu_1, \sigma_1^{2}),\ Y \sim N(\mu_2, \sigma_2^{2})
\;\Longrightarrow\;
X + Y \sim N(\mu_1 + \mu_2,\ \sigma_1^{2} + \sigma_2^{2})
$$
